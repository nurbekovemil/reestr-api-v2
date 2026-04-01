// @ts-nocheck
import { prisma } from '../../config/database';
import { calculateBalance } from '../../utils/balance';
import { NotFoundError, BadRequestError } from '../../utils/errors';

export type Period = { startDate: Date; endDate: Date };

function isPeriod(p?: { startDate?: Date; endDate?: Date }): p is Period {
  return !!p?.startDate && !!p?.endDate;
}

async function getHolderIdsWithTransactionsInPeriod(
  emitentId: number,
  period: Period,
  emissionId?: number
): Promise<Set<number>> {
  const txs = await prisma.transaction.findMany({
    where: {
      emitentId,
      ...(emissionId && { emissionId }),
      contractDate: { gte: period.startDate, lte: period.endDate },
      OR: [{ holderFromId: { not: null } }, { holderToId: { not: null } }],
    },
    select: { holderFromId: true, holderToId: true },
  });
  const ids = new Set<number>();
  for (const t of txs) {
    if (t.holderFromId) ids.add(t.holderFromId);
    if (t.holderToId) ids.add(t.holderToId);
  }
  return ids;
}

export const reportsService = {
  /**
   * Выписка из реестра: эмитент + держатель + список эмиссий акций с балансом.
   * Обязательны emitentId и holderId. При указании периода — только эмиссии, по которым была операция в периоде.
   */
  async getRegistryExtract(
    emitentId: number,
    holderId: number,
    options?: { startDate?: Date; endDate?: Date }
  ) {
    const emitent = await prisma.emitent.findUniqueOrThrow({
      where: { id: emitentId },
    });

    const holder = await prisma.holder.findUniqueOrThrow({
      where: { id: holderId },
      include: {
        type: true,
        status: { select: { id: true, name: true } },
        district: true,
      },
    });

    const securities = await prisma.security.findMany({
      where: {
        emitentId,
        holderId,
      },
      include: {
        emission: {
          include: {
            type: { select: { id: true, name: true } },
          },
        },
        block: true,
        pledgesOut: true,
      },
    });

    let emissions = securities.map((s) => {
      const blocked = s.block?.quantity ?? 0;
      const pledged = s.pledgesOut.reduce(
        (sum, p) => sum + p.pledgedQuantity,
        0
      );
      const balance = calculateBalance(s.quantity, blocked, pledged);
      const totalIssued = s.emission.startCount;
      const percentOfTotal =
        totalIssued > 0
          ? Number(((s.quantity / totalIssued) * 100).toFixed(6))
          : 0;
      return {
        securityId: s.id,
        emission: s.emission,
        quantity: s.quantity,
        totalIssued,
        percentOfTotal,
        purchasedDate: s.purchasedDate,
        balance: {
          total: balance.total,
          blocked: balance.blocked,
          pledged: balance.pledged,
          available: balance.available,
        },
      };
    });

    if (isPeriod(options)) {
      const txsInPeriod = await prisma.transaction.findMany({
        where: {
          emitentId,
          emissionId: { in: securities.map((s) => s.emissionId) },
          contractDate: { gte: options.startDate, lte: options.endDate },
          OR: [{ holderFromId: holderId }, { holderToId: holderId }],
        },
        select: { emissionId: true },
      });
      const emissionIdsInPeriod = new Set(txsInPeriod.map((t) => t.emissionId));
      emissions = emissions.filter((e) =>
        emissionIdsInPeriod.has(e.emission.id)
      );
    }

    // Акции, принятые в залог (держатель — залогодержатель по этому эмитенту)
    const pledgesReceived = await prisma.securityPledge.findMany({
      where: {
        pledgeeId: holderId,
        security: { emitentId },
      },
      include: {
        security: {
          include: {
            emission: {
              include: { type: { select: { id: true, name: true } } },
            },
          },
        },
        pledger: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    const acceptedInPledge = pledgesReceived.map((p) => {
      const totalIssued = p.security.emission.startCount;
      const percentOfTotal =
        totalIssued > 0
          ? Number(((p.pledgedQuantity / totalIssued) * 100).toFixed(6))
          : 0;
      return {
        pledgeId: p.id,
        pledgerId: p.pledgerId,
        pledgerName: p.pledger.name,
        emission: p.security.emission,
        pledgedQuantity: p.pledgedQuantity,
        totalIssued,
        percentOfTotal,
      };
    });

    return {
      emitent: {
        id: emitent.id,
        fullName: emitent.fullName,
        shortName: emitent.shortName,
        directorCompany: emitent.directorCompany,
        legalAddress: emitent.legalAddress,
        postalAddress: emitent.postalAddress,
        phoneNumber: emitent.phoneNumber,
        email: emitent.email,
        bankName: emitent.bankName,
        bankAccount: emitent.bankAccount,
        idNumber: emitent.idNumber,
        capital: emitent.capital != null ? Number(emitent.capital) : null,
        contractDate: emitent.contractDate,
      },
      holder: {
        id: holder.id,
        name: holder.name,
        actualAddress: holder.actualAddress,
        legalAddress: holder.legalAddress,
        phoneNumber: holder.phoneNumber,
        email: holder.email,
        passportType: holder.passportType,
        passportNumber: holder.passportNumber,
        passportAgency: holder.passportAgency,
        inn: holder.inn,
        type: holder.type,
        status: holder.status,
        district: holder.district,
        holderRole: holder.holderRole,
        isNominalHolder: holder.isNominalHolder,
        isManager: holder.isManager,
      },
      emissions,
      acceptedInPledge,
    };
  },

  /**
   * Сохранить факт выдачи выписки из реестра в БД (для аудита и учёта).
   */
  async saveRegistryExtractIssue(data: {
    emitentId: number;
    holderId: number;
    requestedById?: number;
    periodStart?: Date;
    periodEnd?: Date;
    snapshot: unknown;
  }) {
    const snapshotPlain =
      data.snapshot != null
        ? (JSON.parse(JSON.stringify(data.snapshot)) as object)
        : undefined;
    await prisma.registryExtractIssue.create({
      data: {
        emitentId: data.emitentId,
        holderId: data.holderId,
        requestedById: data.requestedById ?? null,
        periodStart: data.periodStart ?? null,
        periodEnd: data.periodEnd ?? null,
        snapshot: snapshotPlain,
      },
    });
  },

  /**
   * Список сохранённых выписок из реестра с фильтрами.
   */
  async getRegistryExtractIssues(filters: {
    emitentId?: number;
    holderId?: number;
    requestedById?: number;
    startDate?: Date;
    endDate?: Date;
  }) {
    const where: Parameters<typeof prisma.registryExtractIssue.findMany>[0]['where'] = {};
    if (filters.emitentId != null) where.emitentId = filters.emitentId;
    if (filters.holderId != null) where.holderId = filters.holderId;
    if (filters.requestedById != null) where.requestedById = filters.requestedById;
    if (filters.startDate != null || filters.endDate != null) {
      where.issuedAt = {};
      if (filters.startDate != null) where.issuedAt.gte = filters.startDate;
      if (filters.endDate != null) where.issuedAt.lte = filters.endDate;
    }

    return prisma.registryExtractIssue.findMany({
      where,
      orderBy: { issuedAt: 'desc' },
      select: {
        id: true,
        emitentId: true,
        holderId: true,
        issuedAt: true,
        periodStart: true,
        periodEnd: true,
        requestedById: true,
        emitent: { select: { id: true, shortName: true, fullName: true } },
        holder: { select: { id: true, name: true } },
        requestedBy: { select: { id: true, login: true } },
      },
    });
  },

  /**
   * Одна сохранённая выписка по id (с полным snapshot).
   */
  async getRegistryExtractIssueById(id: number) {
    const issue = await prisma.registryExtractIssue.findUnique({
      where: { id },
      include: {
        emitent: { select: { id: true, shortName: true, fullName: true } },
        holder: { select: { id: true, name: true } },
        requestedBy: { select: { id: true, login: true } },
      },
    });
    if (!issue) {
      throw new NotFoundError('Сохранённая выписка не найдена');
    }
    return issue;
  },

  /**
   * Удалить сохранённую выписку по id.
   */
  async deleteRegistryExtractIssue(id: number) {
    const issue = await prisma.registryExtractIssue.findUnique({
      where: { id },
    });
    if (!issue) {
      throw new NotFoundError('Сохранённая выписка не найдена');
    }
    await prisma.registryExtractIssue.delete({
      where: { id },
    });
  },

  /**
   * Отчёт для передаточного распоряжения: эмитент, кто передал, кто принял, передаваемые ценные бумаги.
   * Данные берутся из транзакции передачи (operation.group = 'transfer').
   */
  async getTransferOrderReport(transactionId: number) {
    const transaction = await prisma.transaction.findUnique({
      where: { id: transactionId },
      include: {
        emitent: true,
        holderFrom: {
          include: {
            type: true,
            status: { select: { id: true, name: true } },
            district: true,
          },
        },
        holderTo: {
          include: {
            type: true,
            status: { select: { id: true, name: true } },
            district: true,
          },
        },
        operation: true,
        emission: {
          include: {
            type: { select: { id: true, name: true } },
          },
        },
        document: {
          select: { id: true, incomingNumber: true, documentName: true, receivedDate: true, content: true, status: true },
        },
      },
    });

    if (!transaction) {
      throw new NotFoundError('Транзакция не найдена');
    }

    if (transaction.operation.group !== 'transfer') {
      throw new BadRequestError(
        `Передаточное распоряжение применимо только к операциям передачи. Операция транзакции: "${transaction.operation.name}" (группа: ${transaction.operation.group ?? 'не указана'})`
      );
    }

    if (!transaction.holderFromId && !transaction.holderToId) {
      throw new BadRequestError('Не указаны ни передающая, ни принимающая сторона');
    }
    if (!transaction.holderFromId) {
      throw new BadRequestError('Не указана передающая сторона (holderFromId)');
    }
    if (!transaction.holderToId) {
      throw new BadRequestError('Не указана принимающая сторона (holderToId)');
    }

    // Передаваемые ценные бумаги (в одной транзакции — одна эмиссия и количество)
    const securities = [
      {
        emission: transaction.emission,
        quantity: transaction.quantity,
        operation: transaction.operation.name,
        operationCode: transaction.operation.code,
        contractDate: transaction.contractDate,
        amount: transaction.amount != null ? Number(transaction.amount) : null,
        isExchange: transaction.isExchange,
      },
    ];

    return {
      emitent: {
        id: transaction.emitent.id,
        fullName: transaction.emitent.fullName,
        shortName: transaction.emitent.shortName,
        directorCompany: transaction.emitent.directorCompany,
        legalAddress: transaction.emitent.legalAddress,
        postalAddress: transaction.emitent.postalAddress,
        phoneNumber: transaction.emitent.phoneNumber,
        email: transaction.emitent.email,
        bankName: transaction.emitent.bankName,
        bankAccount: transaction.emitent.bankAccount,
        idNumber: transaction.emitent.idNumber,
      },
      holderFrom: {
        id: transaction.holderFrom!.id,
        name: transaction.holderFrom!.name,
        actualAddress: transaction.holderFrom!.actualAddress,
        legalAddress: transaction.holderFrom!.legalAddress,
        phoneNumber: transaction.holderFrom!.phoneNumber,
        email: transaction.holderFrom!.email,
        inn: transaction.holderFrom!.inn,
        type: transaction.holderFrom!.type,
        status: transaction.holderFrom!.status,
        district: transaction.holderFrom!.district,
      },
      holderTo: {
        id: transaction.holderTo!.id,
        name: transaction.holderTo!.name,
        actualAddress: transaction.holderTo!.actualAddress,
        legalAddress: transaction.holderTo!.legalAddress,
        phoneNumber: transaction.holderTo!.phoneNumber,
        email: transaction.holderTo!.email,
        inn: transaction.holderTo!.inn,
        type: transaction.holderTo!.type,
        status: transaction.holderTo!.status,
        district: transaction.holderTo!.district,
      },
      securities,
      contractDate: transaction.contractDate,
      document: transaction.document,
    };
  },

  // Реестр собственников (по эмитенту: список держателей с позициями и долей) + акции, принятые в залог
  async getOwnersRegistry(emitentId: number, options?: {
    emissionId?: number;
    minPercent?: number;
    startDate?: Date;
    endDate?: Date;
  }) {
    await prisma.emitent.findUniqueOrThrow({ where: { id: emitentId } });

    let holderIdsFilter: Set<number> | undefined;
    if (isPeriod(options)) {
      holderIdsFilter = await getHolderIdsWithTransactionsInPeriod(
        emitentId,
        options,
        options.emissionId
      );
      if (holderIdsFilter.size === 0) {
        return { owners: [], acceptedInPledge: [] };
      }
    }

    const securities = await prisma.security.findMany({
      where: {
        emitentId,
        ...(options?.emissionId && { emissionId: options.emissionId }),
        ...(holderIdsFilter && { holderId: { in: Array.from(holderIdsFilter) } }),
      },
      include: {
        holder: {
          include: {
            district: true,
            type: true,
          },
        },
        emission: {
          include: { type: { select: { id: true, name: true } } },
        },
        block: true,
        pledgesOut: true,
      },
    });

    const totalQuantity = securities.reduce((sum, s) => sum + s.quantity, 0);

    const result = securities.map((security) => {
      const emission = security.emission;
      const holder = security.holder;
      const blocked = security.block?.quantity ?? 0;
      const pledged = security.pledgesOut.reduce(
        (sum, p) => sum + p.pledgedQuantity,
        0
      );
      const balance = calculateBalance(security.quantity, blocked, pledged);
      // Доля среди размещённых в выборке (сумма quantity по всем строкам реестра)
      const percentage =
        totalQuantity > 0 ? (security.quantity * 100) / totalQuantity : 0;
      // Доля от выпуска эмиссии (как в выписке из реестра)
      const totalIssued = emission.startCount;
      const percentOfTotal =
        totalIssued > 0
          ? Number(((security.quantity / totalIssued) * 100).toFixed(6))
          : 0;
      const isPreferred = emission.typeId === 2;

      return {
        id: security.id,
        holderId: holder.id,
        holderName: holder.name,
        holderType: holder.type,
        country: holder.district?.name,
        commonQuantity: isPreferred ? 0 : security.quantity,
        commonNominal: isPreferred ? 0 : security.quantity * Number(emission.nominal),
        preferredQuantity: isPreferred ? security.quantity : 0,
        preferredNominal: isPreferred
          ? security.quantity * Number(emission.nominal)
          : 0,
        percentage: Number(percentage.toFixed(6)),
        totalIssued,
        percentOfTotal,
        balance: {
          total: balance.total,
          blocked: balance.blocked,
          pledged: balance.pledged,
          available: balance.available,
        },
      };
    });

    let filtered = result;
    if (options?.minPercent) {
      filtered = result.filter((item) => item.percentage >= options!.minPercent!);
    }

    // Дополнить паспортными данными
    const holderIds = [...new Set(filtered.map((e) => e.holderId))];
    const holders = await prisma.holder.findMany({
      where: { id: { in: holderIds } },
      select: {
        id: true,
        passportType: true,
        passportNumber: true,
        passportAgency: true,
        actualAddress: true,
      },
    });
    const holdersMap = new Map(holders.map((h) => [h.id, h]));

    const owners = filtered.map((item) => {
      const holder = holdersMap.get(item.holderId);
      return {
        ...item,
        passport: holder
          ? `${holder.passportType || ''} ${holder.passportNumber || ''} ${holder.passportAgency || ''}`.trim()
          : '',
        address: holder?.actualAddress || '',
      };
    });

    // Акции, принятые в залог (залогодержатель, залогодатель, эмиссия, количество)
    const pledgesReceived = await prisma.securityPledge.findMany({
      where: {
        security: {
          emitentId,
          ...(options?.emissionId && { emissionId: options.emissionId }),
        },
      },
      include: {
        security: {
          include: {
            emission: {
              include: { type: { select: { id: true, name: true } } },
            },
          },
        },
        pledger: {
          select: {
            id: true,
            name: true,
          },
        },
        pledgee: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    const acceptedInPledge = pledgesReceived.map((p) => ({
      pledgeId: p.id,
      pledgeeId: p.pledgeeId,
      pledgeeName: p.pledgee.name,
      pledgerId: p.pledgerId,
      pledgerName: p.pledger.name,
      emission: p.security.emission,
      pledgedQuantity: p.pledgedQuantity,
    }));

    return {
      owners: totalQuantity === 0 ? [] : owners,
      acceptedInPledge,
    };
  },

  /**
   * 1. Реестр акционеров.
   * Наименование, Простых акции, Номинал простых, Привилегированные, Номинал привилегированных, % от количества, Регион.
   * Агрегация по держателю (одна строка на держателя). Период — только держатели с операциями в диапазоне дат.
   */
  async getShareholderRegister(emitentId: number, options?: {
    emissionId?: number;
    minPercent?: number;
    startDate?: Date;
    endDate?: Date;
  }) {
    await prisma.emitent.findUniqueOrThrow({ where: { id: emitentId } });

    let holderIdsFilter: Set<number> | undefined;
    if (isPeriod(options)) {
      holderIdsFilter = await getHolderIdsWithTransactionsInPeriod(
        emitentId,
        options,
        options.emissionId
      );
      if (holderIdsFilter.size === 0) {
        return { totalQuantity: 0, rows: [] };
      }
    }

    const securities = await prisma.security.findMany({
      where: {
        emitentId,
        ...(options?.emissionId && { emissionId: options.emissionId }),
        ...(holderIdsFilter && { holderId: { in: Array.from(holderIdsFilter) } }),
      },
      include: {
        holder: {
          include: { district: true },
        },
        emission: {
          include: { type: { select: { id: true, name: true } } },
        },
      },
    });

    const totalQuantity = securities.reduce((sum, s) => sum + s.quantity, 0);
    const byHolder = new Map<number, {
      holderId: number;
      name: string;
      region: string | null;
      commonQuantity: number;
      commonNominal: number;
      preferredQuantity: number;
      preferredNominal: number;
    }>();

    for (const s of securities) {
      const isPreferred = s.emission.typeId === 2;
      const nominal = Number(s.emission.nominal);
      const commonQ = isPreferred ? 0 : s.quantity;
      const commonN = isPreferred ? 0 : s.quantity * nominal;
      const prefQ = isPreferred ? s.quantity : 0;
      const prefN = isPreferred ? s.quantity * nominal : 0;

      const existing = byHolder.get(s.holderId);
      if (existing) {
        existing.commonQuantity += commonQ;
        existing.commonNominal += commonN;
        existing.preferredQuantity += prefQ;
        existing.preferredNominal += prefN;
      } else {
        byHolder.set(s.holderId, {
          holderId: s.holderId,
          name: s.holder.name,
          region: s.holder.district?.name ?? null,
          commonQuantity: commonQ,
          commonNominal: commonN,
          preferredQuantity: prefQ,
          preferredNominal: prefN,
        });
      }
    }

    let rows = Array.from(byHolder.values()).map((row) => {
      const percentOfQuantity =
        totalQuantity > 0
          ? Number(((row.commonQuantity + row.preferredQuantity) * 100 / totalQuantity).toFixed(6))
          : 0;
      return {
        name: row.name,
        commonQuantity: row.commonQuantity,
        commonNominal: row.commonNominal,
        preferredQuantity: row.preferredQuantity,
        preferredNominal: row.preferredNominal,
        percentOfQuantity,
        region: row.region,
      };
    });

    if (options?.minPercent != null) {
      rows = rows.filter((r) => r.percentOfQuantity >= options!.minPercent!);
    }

    return { totalQuantity, rows };
  },

  /**
   * 2. Реестр владельцев именных ЦБ.
   * Ф.И.О, Простые акции, Номинал простых, Привилегированные акции, Номинал привилегированных, % от кол-во, Паспорт, Адрес, Регион.
   * Агрегация по держателю с паспортными данными и адресом. Период — только держатели с операциями в диапазоне дат.
   */
  async getNominalHoldersRegister(emitentId: number, options?: {
    emissionId?: number;
    minPercent?: number;
    startDate?: Date;
    endDate?: Date;
  }) {
    await prisma.emitent.findUniqueOrThrow({ where: { id: emitentId } });

    let holderIdsFilter: Set<number> | undefined;
    if (isPeriod(options)) {
      holderIdsFilter = await getHolderIdsWithTransactionsInPeriod(
        emitentId,
        options,
        options.emissionId
      );
      if (holderIdsFilter.size === 0) {
        return { totalQuantity: 0, rows: [] };
      }
    }

    const securities = await prisma.security.findMany({
      where: {
        emitentId,
        ...(options?.emissionId && { emissionId: options.emissionId }),
        ...(holderIdsFilter && { holderId: { in: Array.from(holderIdsFilter) } }),
      },
      include: {
        holder: {
          include: { district: true },
        },
        emission: {
          include: { type: { select: { id: true, name: true } } },
        },
      },
    });

    const totalQuantity = securities.reduce((sum, s) => sum + s.quantity, 0);
    const byHolder = new Map<number, {
      holderId: number;
      commonQuantity: number;
      commonNominal: number;
      preferredQuantity: number;
      preferredNominal: number;
    }>();

    for (const s of securities) {
      const isPreferred = s.emission.typeId === 2;
      const nominal = Number(s.emission.nominal);
      const commonQ = isPreferred ? 0 : s.quantity;
      const commonN = isPreferred ? 0 : s.quantity * nominal;
      const prefQ = isPreferred ? s.quantity : 0;
      const prefN = isPreferred ? s.quantity * nominal : 0;

      const existing = byHolder.get(s.holderId);
      if (existing) {
        existing.commonQuantity += commonQ;
        existing.commonNominal += commonN;
        existing.preferredQuantity += prefQ;
        existing.preferredNominal += prefN;
      } else {
        byHolder.set(s.holderId, {
          holderId: s.holderId,
          commonQuantity: commonQ,
          commonNominal: commonN,
          preferredQuantity: prefQ,
          preferredNominal: prefN,
        });
      }
    }

    const holderIds = Array.from(byHolder.keys());
    const holders = await prisma.holder.findMany({
      where: { id: { in: holderIds } },
      select: {
        id: true,
        name: true,
        actualAddress: true,
        passportType: true,
        passportNumber: true,
        passportAgency: true,
        district: { select: { name: true } },
      },
    });
    const holderMap = new Map(holders.map((h) => [h.id, h]));

    let rows = Array.from(byHolder.entries()).map(([holderId, row]) => {
      const h = holderMap.get(holderId);
      const totalQ = row.commonQuantity + row.preferredQuantity;
      const percentOfQuantity =
        totalQuantity > 0 ? Number((totalQ * 100 / totalQuantity).toFixed(6)) : 0;
      const passport = h
        ? [h.passportType, h.passportNumber, h.passportAgency].filter(Boolean).join(' ').trim()
        : '';
      return {
        fullName: h?.name ?? '',
        commonQuantity: row.commonQuantity,
        commonNominal: row.commonNominal,
        preferredQuantity: row.preferredQuantity,
        preferredNominal: row.preferredNominal,
        percentOfQuantity,
        passport: passport || null,
        address: h?.actualAddress ?? null,
        region: h?.district?.name ?? null,
      };
    });

    if (options?.minPercent != null) {
      rows = rows.filter((r) => r.percentOfQuantity >= options!.minPercent!);
    }

    return { totalQuantity, rows };
  },

  /**
   * 3. Реестр владельцев именных по номерам ЦБ.
   * Обязателен выбор эмиссии. Наименование, Эмиссии, Простые акции, Номинал простых, Привилегированные акции, Номинал привилегированных, % от кол-во.
   * Период — только держатели с операциями по этой эмиссии в диапазоне дат.
   */
  async getNominalHoldersByEmission(
    emitentId: number,
    emissionId: number,
    options?: { startDate?: Date; endDate?: Date }
  ) {
    const emission = await prisma.emission.findFirstOrThrow({
      where: { id: emissionId, emitentId },
      include: { type: { select: { id: true, name: true } } },
    });

    let holderIdsFilter: Set<number> | undefined;
    if (isPeriod(options)) {
      holderIdsFilter = await getHolderIdsWithTransactionsInPeriod(
        emitentId,
        options,
        emissionId
      );
      if (holderIdsFilter.size === 0) {
        return {
          emission: {
            id: emission.id,
            regNumber: emission.regNumber,
            type: emission.type.name,
            nominal: Number(emission.nominal),
            startCount: emission.startCount,
          },
          totalQuantity: 0,
          rows: [],
        };
      }
    }

    const securities = await prisma.security.findMany({
      where: {
        emitentId,
        emissionId,
        ...(holderIdsFilter && { holderId: { in: Array.from(holderIdsFilter) } }),
      },
      include: {
        holder: { select: { id: true, name: true } },
        emission: { include: { type: { select: { id: true, name: true } } } },
      },
    });

    const totalQuantity = securities.reduce((sum, s) => sum + s.quantity, 0);

    const rows = securities.map((s) => {
      const isPreferred = s.emission.typeId === 2;
      const nominal = Number(s.emission.nominal);
      const percentOfQuantity =
        totalQuantity > 0
          ? Number((s.quantity * 100 / totalQuantity).toFixed(6))
          : 0;
      return {
        name: s.holder.name,
        emission: {
          id: s.emission.id,
          regNumber: s.emission.regNumber,
          type: s.emission.type.name,
          nominal: Number(s.emission.nominal),
          startCount: s.emission.startCount,
        },
        commonQuantity: isPreferred ? 0 : s.quantity,
        commonNominal: isPreferred ? 0 : s.quantity * nominal,
        preferredQuantity: isPreferred ? s.quantity : 0,
        preferredNominal: isPreferred ? s.quantity * nominal : 0,
        percentOfQuantity,
      };
    });

    return {
      emission: {
        id: emission.id,
        regNumber: emission.regNumber,
        type: emission.type.name,
        nominal: Number(emission.nominal),
        startCount: emission.startCount,
      },
      totalQuantity,
      rows,
    };
  },

  // Лицевой счет держателя. Период — фильтр транзакций по дате операции.
  async getHolderAccount(
    emitentId: number,
    holderId: number,
    options?: { startDate?: Date; endDate?: Date }
  ) {
    const emitent = await prisma.emitent.findUniqueOrThrow({
      where: { id: emitentId },
    });

    const holder = await prisma.holder.findUniqueOrThrow({
      where: { id: holderId },
      include: {
        type: true,
        status: { select: { id: true, name: true } },
        district: true,
      },
    });

    const securities = await prisma.security.findMany({
      where: {
        emitentId,
        holderId,
      },
      include: {
        emission: {
          include: {
            type: { select: { id: true, name: true } },
          },
        },
        block: true,
        pledgesOut: true,
      },
    });

    const transactions = await prisma.transaction.findMany({
      where: {
        emitentId,
        OR: [{ holderFromId: holderId }, { holderToId: holderId }],
        ...(isPeriod(options) && {
          contractDate: {
            gte: options.startDate,
            lte: options.endDate,
          },
        }),
      },
      include: {
        operation: true,
        emission: {
          select: {
            id: true,
            regNumber: true,
          },
        },
        holderFrom: {
          select: {
            id: true,
            name: true,
          },
        },
        holderTo: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        contractDate: 'desc',
      },
    });

    // Получить залоги, которые держатель получил от других (pledgee)
    const pledgesIn = await prisma.securityPledge.findMany({
      where: {
        pledgeeId: holderId,
        security: {
          emitentId,
        },
      },
      include: {
        security: {
          select: {
            emissionId: true,
          },
        },
      },
    });

    // Сгруппировать pledgedIn по emissionId
    const pledgedInByEmission = new Map<number, number>();
    pledgesIn.forEach((pledge) => {
      const emissionId = pledge.security.emissionId;
      const current = pledgedInByEmission.get(emissionId) || 0;
      pledgedInByEmission.set(emissionId, current + pledge.pledgedQuantity);
    });

    return {
      emitent: {
        id: emitent.id,
        fullName: emitent.fullName,
        shortName: emitent.shortName,
      },
      holder,
      securities: securities.map((s) => {
        const blocked = s.block?.quantity ?? 0;
        const pledgedOut = s.pledgesOut.reduce(
          (sum, p) => sum + p.pledgedQuantity,
          0
        );
        const pledgedIn = pledgedInByEmission.get(s.emissionId) || 0;
        const balance = calculateBalance(s.quantity, blocked, pledgedOut);

        return {
          id: s.id,
          emission: s.emission,
          quantity: s.quantity,
          purchasedDate: s.purchasedDate,
          balance: {
            ...balance,
            pledgedIn,
          },
        };
      }),
      transactions,
    };
  },

  // Квартальный отчет. Период — year/quarter или явные startDate/endDate.
  async getQuarterlyReport(options?: {
    year?: number;
    quarter?: number;
    startDate?: Date;
    endDate?: Date;
  }) {
    let startDate: Date | undefined;
    let endDate: Date | undefined;

    if (isPeriod(options)) {
      startDate = options.startDate;
      endDate = options.endDate;
    } else if (options?.year) {
      if (options.quarter && options.quarter > 0) {
        const monthStart = (options.quarter - 1) * 3;
        const monthEnd = monthStart + 2;
        startDate = new Date(options.year, monthStart, 1);
        endDate = new Date(options.year, monthEnd + 1, 0, 23, 59, 59, 999);
      } else {
        startDate = new Date(options.year, 0, 1);
        endDate = new Date(options.year, 11, 31, 23, 59, 59, 999);
      }
    }

    const transactions = await prisma.transaction.findMany({
      where: {
        ...(startDate &&
          endDate && {
            contractDate: {
              gte: startDate,
              lte: endDate,
            },
          }),
      },
      include: {
        operation: true,
        emitent: {
          select: {
            id: true,
            fullName: true,
          },
        },
        emission: {
          select: {
            id: true,
            regNumber: true,
          },
        },
      },
    });

    // Фиксированный порядок небиржевых операций
    const NON_EXCHANGE_OPS = [
      { key: 'INHERITANCE',       name: 'Наследство' },
      { key: 'PLEDGE',            name: 'Залог' },
      { key: 'EXCHANGE',          name: 'Мена' },
      { key: 'TRUST_MANAGEMENT',  name: 'Доверительное управление' },
      { key: 'SALE',              name: 'Продажа' },
      { key: 'DONATION',          name: 'Дарение' },
    ];
    const KNOWN_CODES = new Set(NON_EXCHANGE_OPS.map((o) => o.key));

    const makeEmptyOps = () => {
      const ops = new Map<string, any>();
      // exchange slot — заполняется из транзакций
      ops.set('exchange', { isExchange: true,  operationCode: null, operationName: 'Биржевые', count: 0, quantity: 0, amount: 0 });
      for (const op of NON_EXCHANGE_OPS) {
        ops.set(op.key, { isExchange: false, operationCode: op.key, operationName: op.name, count: 0, quantity: 0, amount: 0 });
      }
      ops.set('OTHER', { isExchange: false, operationCode: null, operationName: 'Другие', count: 0, quantity: 0, amount: 0 });
      return ops;
    };

    // Структура: emitents -> emissions -> operations
    const emitenMap = new Map<number, { id: number; fullName: string; emissions: Map<number, { id: number; regNumber: string; operations: Map<string, any> }> }>();

    for (const tx of transactions) {
      const isExchange = tx.isExchange ?? false;

      if (!emitenMap.has(tx.emitentId)) {
        emitenMap.set(tx.emitentId, { id: tx.emitentId, fullName: tx.emitent.fullName, emissions: new Map() });
      }
      const emitent = emitenMap.get(tx.emitentId)!;

      if (!emitent.emissions.has(tx.emissionId)) {
        emitent.emissions.set(tx.emissionId, { id: tx.emissionId, regNumber: tx.emission.regNumber, operations: makeEmptyOps() });
      }
      const emission = emitent.emissions.get(tx.emissionId)!;

      const opCode = tx.operation.code ?? '';
      const opKey = isExchange ? 'exchange' : KNOWN_CODES.has(opCode) ? opCode : 'OTHER';
      const op = emission.operations.get(opKey)!;
      op.count++;
      op.quantity += tx.quantity;
      op.amount += Number(tx.amount || 0);
    }

    return Array.from(emitenMap.values()).map((emitent) => ({
      emitent: { id: emitent.id, fullName: emitent.fullName },
      emissions: Array.from(emitent.emissions.values()).map((emission) => ({
        emission: { id: emission.id, regNumber: emission.regNumber },
        operations: Array.from(emission.operations.values()),
      })),
    }));
  },

  // Dashboard. Период — добавляет transactionCountInPeriod в ответ.
  async getDashboard(options?: { startDate?: Date; endDate?: Date }) {
    const [holderCount, emitentCount, emissionCount] = await Promise.all([
      prisma.holder.count(),
      prisma.emitent.count(),
      prisma.emission.count(),
    ]);

    const emissions = await prisma.emission.findMany({
      include: {
        type: { select: { id: true, name: true } },
      },
    });

    const totalVolumePrice = emissions.reduce((sum, e) => {
      return sum + Number(e.nominal) * e.startCount;
    }, 0);

    let transactionCountInPeriod: number | undefined;
    if (isPeriod(options)) {
      transactionCountInPeriod = await prisma.transaction.count({
        where: {
          contractDate: {
            gte: options.startDate,
            lte: options.endDate,
          },
        },
      });
    }

    return {
      holderCount,
      emitentCount,
      emissionCount,
      totalVolumePrice,
      ...(transactionCountInPeriod !== undefined && {
        period: { startDate: options!.startDate, endDate: options!.endDate },
        transactionCountInPeriod,
      }),
    };
  },

  // Заблокированные ЦБ. Период — фильтр по дате блокировки (blockDate).
  async getBlockedSecurities(
    emitentId: number,
    options?: { startDate?: Date; endDate?: Date }
  ) {
    const securities = await prisma.security.findMany({
      where: {
        emitentId,
        block: {
          isNot: null,
          ...(isPeriod(options) && {
            blockDate: {
              gte: options.startDate,
              lte: options.endDate,
            },
          }),
        },
      },
      include: {
        holder: {
          select: {
            id: true,
            name: true,
          },
        },
        block: true,
      },
    });

    return securities
      .filter((s) => s.block && s.block.quantity > 0)
      .map((s) => ({
        id: s.id,
        holderId: s.holder.id,
        holderName: s.holder.name,
        securityQuantity: s.quantity,
        blockedQuantity: s.block!.quantity,
      }));
  },

  // Регистрационный журнал
  async getRegistrationJournal(emitentId: number, options?: {
    startDate?: Date;
    endDate?: Date;
    emissionId?: number;
  }) {
    const transactions = await prisma.transaction.findMany({
      where: {
        emitentId,
        ...(options?.emissionId && { emissionId: options.emissionId }),
        ...(options?.startDate &&
          options?.endDate && {
            contractDate: {
              gte: options.startDate,
              lte: options.endDate,
            },
          }),
      },
      include: {
        operation: true,
        holderFrom: {
          select: {
            id: true,
            name: true,
          },
        },
        holderTo: {
          select: {
            id: true,
            name: true,
          },
        },
        emission: {
          include: {
            type: { select: { id: true, name: true } },
          },
        },
        document: { select: { incomingNumber: true } },
      },
      orderBy: {
        contractDate: 'asc', // Хронологический порядок
      },
    });

    // Формируем журнал с принципом двойной записи
    return transactions.map((tx, index) => ({
      recordNumber: index + 1,
      receivedDate: tx.contractDate,
      executionDate: tx.createdAt,
      operationType: tx.operation.name,
      holderFrom: tx.holderFrom ? {
        id: tx.holderFrom.id,
        name: tx.holderFrom.name,
        accountNumber: tx.holderFrom.id, // Используем ID как номер счета
      } : null,
      holderTo: tx.holderTo ? {
        id: tx.holderTo.id,
        name: tx.holderTo.name,
        accountNumber: tx.holderTo.id,
      } : null,
      emission: {
        id: tx.emission.id,
        regNumber: tx.emission.regNumber,
        type: tx.emission.type.name,
      },
      quantity: tx.quantity,
      amount: tx.amount ? Number(tx.amount) : null,
      documentNumber: tx.document?.incomingNumber || null,
    }));
  },

  // Заложенные ЦБ. Период — только ЦБ, по которым была операция в диапазоне дат (держатель участвовал в сделке).
  async getPledgedSecurities(
    emitentId: number,
    options?: { startDate?: Date; endDate?: Date }
  ) {
    let holderIdsFilter: Set<number> | undefined;
    if (isPeriod(options)) {
      holderIdsFilter = await getHolderIdsWithTransactionsInPeriod(
        emitentId,
        options
      );
      if (holderIdsFilter.size === 0) {
        return [];
      }
    }

    const securities = await prisma.security.findMany({
      where: {
        emitentId,
        ...(holderIdsFilter && { holderId: { in: Array.from(holderIdsFilter) } }),
        pledgesOut: {
          some: {},
        },
      },
      include: {
        holder: {
          select: {
            id: true,
            name: true,
          },
        },
        pledgesOut: {
          include: {
            pledgee: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    return securities.map((s) => {
      const pledgedOut = s.pledgesOut.reduce(
        (sum, p) => sum + p.pledgedQuantity,
        0
      );

      return {
        id: s.id,
        holderId: s.holder.id,
        holderName: s.holder.name,
        securityQuantity: s.quantity,
        pledgedOutQuantity: pledgedOut > 0 ? pledgedOut : null,
      };
    });
  },
};