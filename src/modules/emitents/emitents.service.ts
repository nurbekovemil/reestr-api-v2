import { prisma } from '../../config/database';
import { CreateEmitentInput, UpdateEmitentInput } from './emitents.schema';
import { NotFoundError } from '../../utils/errors';
import { journalService } from '../journal/journal.service';
import { calculateBalance } from '../../utils/balance';

export const emitentsService = {
  /**
   * Общая аналитика по всем эмитентам (агрегаты без фильтра по emitentId).
   */
  async getGlobalAnalytics(options?: { startDate?: Date; endDate?: Date }) {
    const periodFilter = options?.startDate && options?.endDate
      ? { gte: options.startDate, lte: options.endDate }
      : undefined;

    const [
      emitentsCount,
      securitiesAgg,
      emissionsCount,
      transactionsCount,
      transactionsInPeriod,
      operationGroups,
      blockedAgg,
      pledgedAgg,
      dividendsAgg,
      incomingDocsPending,
      incomingDocsProcessed,
      incomingDocsRejected,
      journalEntriesCount,
      registryExtractsCount,
      holderTypeGroups,
      topHoldersRaw,
      firstTransactionsByHolder,
    ] = await Promise.all([
      prisma.emitent.count(),
      prisma.security.aggregate({
        _sum: { quantity: true },
        _count: { holderId: true },
      }),
      prisma.emission.count(),
      prisma.transaction.count(),
      periodFilter
        ? prisma.transaction.count({ where: { contractDate: periodFilter } })
        : Promise.resolve(null),
      prisma.transaction.groupBy({
        by: ['operationId'],
        where: periodFilter ? { contractDate: periodFilter } : undefined,
        _count: { id: true },
      }),
      prisma.securityBlock.aggregate({ _sum: { quantity: true } }),
      prisma.securityPledge.aggregate({ _sum: { pledgedQuantity: true } }),
      prisma.dividend.aggregate({
        _count: { id: true },
        _sum: { amountPay: true },
      }),
      prisma.document.count({ where: { status: 'PENDING' } }),
      prisma.document.count({ where: { status: 'PROCESSED' } }),
      prisma.document.count({ where: { status: 'REJECTED' } }),
      prisma.journal.count(),
      prisma.registryExtractIssue.count(),
      prisma.security.groupBy({
        by: ['holderId'],
        _sum: { quantity: true },
      }),
      prisma.security.groupBy({
        by: ['holderId'],
        _sum: { quantity: true },
        orderBy: { _sum: { quantity: 'desc' } },
        take: 10,
      }),
      periodFilter
        ? prisma.transaction.groupBy({
            by: ['holderToId'],
            where: {
              holderToId: { not: null },
              operation: { group: 'transfer' },
            },
            _min: { contractDate: true },
          })
        : Promise.resolve(null),
    ]);

    const holdersGrouped = await prisma.security.groupBy({
      by: ['holderId'],
    });
    const holdersCount = holdersGrouped.length;

    const operationIds = operationGroups.map((g) => g.operationId);
    const operations = operationIds.length
      ? await prisma.transactionOperation.findMany({
          where: { id: { in: operationIds } },
          select: { id: true, code: true, name: true },
        })
      : [];
    const opMap = new Map(operations.map((o) => [o.id, o]));
    const operationsByType = operationGroups.map((g) => ({
      operationId: g.operationId,
      code: opMap.get(g.operationId)?.code ?? null,
      name: opMap.get(g.operationId)?.name ?? null,
      count: g._count.id,
    }));

    const holderIds = holdersGrouped.map((g) => g.holderId);
    const holders = holderIds.length
      ? await prisma.holder.findMany({
          where: { id: { in: holderIds } },
          select: { id: true, typeId: true, type: { select: { name: true } } },
        })
      : [];
    const typeCountMap = new Map<number, { name: string; count: number }>();
    for (const h of holders) {
      const entry = typeCountMap.get(h.typeId);
      if (!entry) {
        typeCountMap.set(h.typeId, { name: h.type.name, count: 1 });
      } else {
        entry.count += 1;
      }
    }
    const holdersByType = Array.from(typeCountMap.entries()).map(([typeId, v]) => ({
      typeId,
      name: v.name,
      count: v.count,
      percent: holdersCount > 0 ? Math.round((v.count / holdersCount) * 100 * 10) / 10 : 0,
    }));

    const topHolderIds = topHoldersRaw.map((r) => r.holderId);
    const topHolderNames = topHolderIds.length
      ? await prisma.holder.findMany({
          where: { id: { in: topHolderIds } },
          select: { id: true, name: true },
        })
      : [];
    const nameMap = new Map(topHolderNames.map((h) => [h.id, h.name]));
    const totalQty = securitiesAgg._sum.quantity ?? 0;
    const topHolders = topHoldersRaw.map((r) => ({
      holderId: r.holderId,
      name: nameMap.get(r.holderId) ?? null,
      totalQuantity: r._sum.quantity ?? 0,
      percent:
        totalQty > 0
          ? Math.round(((r._sum.quantity ?? 0) / totalQty) * 100 * 100) / 100
          : 0,
    }));

    let newHoldersInPeriod: number | null = null;
    if (periodFilter && firstTransactionsByHolder) {
      const newHolderIds = new Set<number>();
      for (const row of firstTransactionsByHolder) {
        if (!row.holderToId || !row._min.contractDate) continue;
        const minDate = row._min.contractDate;
        if (minDate >= options!.startDate! && minDate <= options!.endDate!) {
          newHolderIds.add(row.holderToId);
        }
      }
      newHoldersInPeriod = newHolderIds.size;
    }

    return {
      emitentsCount,
      holdersCount,
      emissionsCount,
      transactionsCount,
      securitiesTotalQuantity: totalQty,
      blockedQuantity: blockedAgg._sum.quantity ?? 0,
      pledgedQuantity: pledgedAgg._sum.pledgedQuantity ?? 0,
      operationsByType,
      dividendsCount: dividendsAgg._count.id,
      dividendsTotalAmount: dividendsAgg._sum.amountPay ?? 0,
      documents: {
        pending: incomingDocsPending,
        processed: incomingDocsProcessed,
        rejected: incomingDocsRejected,
        total: incomingDocsPending + incomingDocsProcessed + incomingDocsRejected,
      },
      journalEntriesCount,
      registryExtractsCount,
      holdersByType,
      topHolders,
      ...(periodFilter && {
        period: {
          startDate: options!.startDate,
          endDate: options!.endDate,
          transactionsInPeriod,
          newHoldersInPeriod,
        },
      }),
    };
  },

  async findAll() {
    return prisma.emitent.findMany({
      orderBy: { fullName: 'asc' },
    });
  },

  async findById(id: number) {
    const emitent = await prisma.emitent.findUnique({
      where: { id },
      include: {
        emissions: {
          include: { type: { select: { id: true, name: true } } },
        },
      },
    });

    if (!emitent) {
      throw new NotFoundError('Эмитент не найден');
    }

    return emitent;
  },

  async create(data: CreateEmitentInput, createdById?: number) {
    return prisma.$transaction(async (tx) => {
      const emitent = await tx.emitent.create({
        data: {
          fullName: data.fullName,
          shortName: data.shortName,
          directorCompany: data.directorCompany,
          legalAddress: data.legalAddress,
          postalAddress: data.postalAddress,
          phoneNumber: data.phoneNumber,
          email: data.email || null,
          bankName: data.bankName,
          bankAccount: data.bankAccount,
          idNumber: data.idNumber,
          capital: data.capital,
          contractDate: data.contractDate ? new Date(data.contractDate) : null,
          createdById: createdById ?? null,
        },
      });
      await journalService.logEmitentCreated(emitent.id, emitent, tx, createdById);
      return emitent;
    });
  },

  async update(id: number, data: UpdateEmitentInput, createdById?: number) {
    const oldEmitent = await this.findById(id);

    return prisma.$transaction(async (tx) => {
      const updatedEmitent = await tx.emitent.update({
        where: { id },
        data: {
          ...data,
          email:
            data.email === undefined
              ? undefined
              : data.email === '' || data.email === null
                ? null
                : data.email,
          contractDate:
            data.contractDate === undefined
              ? undefined
              : data.contractDate === null
                ? null
                : new Date(data.contractDate),
        },
      });
      await journalService.logEmitentUpdated(id, oldEmitent, updatedEmitent, tx, createdById);
      return updatedEmitent;
    });
  },

  async getAnalytics(emitentId: number, options?: { startDate?: Date; endDate?: Date }) {
    await this.findById(emitentId);

    const periodFilter = options?.startDate && options?.endDate
      ? { gte: options.startDate, lte: options.endDate }
      : undefined;

    const [
      securitiesAgg,
      emissionsCount,
      transactionsCount,
      transactionsInPeriod,
      operationGroups,
      blockedAgg,
      pledgedAgg,
      dividendsAgg,
      incomingDocsPending,
      incomingDocsProcessed,
      incomingDocsRejected,
      journalEntriesCount,
      registryExtractsCount,
      holderTypeGroups,
      topHoldersRaw,
      firstTransactionsByHolder,
    ] = await Promise.all([
      // holdersCount + securitiesTotalQuantity
      prisma.security.aggregate({
        where: { emitentId },
        _sum: { quantity: true },
        _count: { holderId: true },
      }),
      prisma.emission.count({ where: { emitentId } }),
      prisma.transaction.count({ where: { emitentId } }),
      // transactionsInPeriod (null если нет периода)
      periodFilter
        ? prisma.transaction.count({ where: { emitentId, contractDate: periodFilter } })
        : Promise.resolve(null),
      // операции по типам (за период если задан)
      prisma.transaction.groupBy({
        by: ['operationId'],
        where: { emitentId, ...(periodFilter && { contractDate: periodFilter }) },
        _count: { id: true },
      }),
      // заблокировано
      prisma.securityBlock.aggregate({
        where: { security: { emitentId } },
        _sum: { quantity: true },
      }),
      // в залоге
      prisma.securityPledge.aggregate({
        where: { security: { emitentId } },
        _sum: { pledgedQuantity: true },
      }),
      // дивиденды
      prisma.dividend.aggregate({
        where: { emitentId },
        _count: { id: true },
        _sum: { amountPay: true },
      }),
      // входящие документы по статусам
      prisma.document.count({ where: { emitentId, status: 'PENDING' } }),
      prisma.document.count({ where: { emitentId, status: 'PROCESSED' } }),
      prisma.document.count({ where: { emitentId, status: 'REJECTED' } }),
      prisma.journal.count({ where: { emitentId } }),
      prisma.registryExtractIssue.count({ where: { emitentId } }),
      // держатели по типу (через securities)
      prisma.security.groupBy({
        by: ['holderId'],
        where: { emitentId },
        _sum: { quantity: true },
      }),
      // топ держателей
      prisma.security.groupBy({
        by: ['holderId'],
        where: { emitentId },
        _sum: { quantity: true },
        orderBy: { _sum: { quantity: 'desc' } },
        take: 10,
      }),
      // для newHoldersInPeriod: минимальная дата транзакции для каждого держателя
      periodFilter
        ? prisma.transaction.groupBy({
            by: ['holderToId'],
            where: {
              emitentId,
              holderToId: { not: null },
              operation: { group: 'transfer' },
            },
            _min: { contractDate: true },
          })
        : Promise.resolve(null),
    ]);

    // holdersCount — distinct holderId (groupBy gives N rows = N holders)
    const holdersGrouped = await prisma.security.groupBy({
      by: ['holderId'],
      where: { emitentId },
    });
    const holdersCount = holdersGrouped.length;

    // операции по типам: дополнить name/code из TransactionOperation
    const operationIds = operationGroups.map((g) => g.operationId);
    const operations = operationIds.length
      ? await prisma.transactionOperation.findMany({
          where: { id: { in: operationIds } },
          select: { id: true, code: true, name: true },
        })
      : [];
    const opMap = new Map(operations.map((o) => [o.id, o]));
    const operationsByType = operationGroups.map((g) => ({
      operationId: g.operationId,
      code: opMap.get(g.operationId)?.code ?? null,
      name: opMap.get(g.operationId)?.name ?? null,
      count: g._count.id,
    }));

    // holdersByType: определяем тип каждого держателя
    const holderIds = holdersGrouped.map((g) => g.holderId);
    const holders = holderIds.length
      ? await prisma.holder.findMany({
          where: { id: { in: holderIds } },
          select: { id: true, typeId: true, type: { select: { name: true } } },
        })
      : [];
    const typeCountMap = new Map<number, { name: string; count: number }>();
    for (const h of holders) {
      const entry = typeCountMap.get(h.typeId);
      if (!entry) {
        typeCountMap.set(h.typeId, { name: h.type.name, count: 1 });
      } else {
        entry.count += 1;
      }
    }
    const holdersByType = Array.from(typeCountMap.entries()).map(([typeId, v]) => ({
      typeId,
      name: v.name,
      count: v.count,
      percent: holdersCount > 0 ? Math.round((v.count / holdersCount) * 100 * 10) / 10 : 0,
    }));

    // topHolders: имена
    const topHolderIds = topHoldersRaw.map((r) => r.holderId);
    const topHolderNames = topHolderIds.length
      ? await prisma.holder.findMany({
          where: { id: { in: topHolderIds } },
          select: { id: true, name: true },
        })
      : [];
    const nameMap = new Map(topHolderNames.map((h) => [h.id, h.name]));
    const totalQty = securitiesAgg._sum.quantity ?? 0;
    const topHolders = topHoldersRaw.map((r) => ({
      holderId: r.holderId,
      name: nameMap.get(r.holderId) ?? null,
      totalQuantity: r._sum.quantity ?? 0,
      percent:
        totalQty > 0
          ? Math.round(((r._sum.quantity ?? 0) / totalQty) * 100 * 100) / 100
          : 0,
    }));

    // newHoldersInPeriod
    let newHoldersInPeriod: number | null = null;
    if (periodFilter && firstTransactionsByHolder) {
      const newHolderIds = new Set<number>();
      for (const row of firstTransactionsByHolder) {
        if (!row.holderToId || !row._min.contractDate) continue;
        const minDate = row._min.contractDate;
        if (minDate >= options!.startDate! && minDate <= options!.endDate!) {
          newHolderIds.add(row.holderToId);
        }
      }
      newHoldersInPeriod = newHolderIds.size;
    }

    return {
      holdersCount,
      emissionsCount,
      transactionsCount,
      securitiesTotalQuantity: totalQty,
      blockedQuantity: blockedAgg._sum.quantity ?? 0,
      pledgedQuantity: pledgedAgg._sum.pledgedQuantity ?? 0,
      operationsByType,
      dividendsCount: dividendsAgg._count.id,
      dividendsTotalAmount: dividendsAgg._sum.amountPay ?? 0,
      documents: {
        pending: incomingDocsPending,
        processed: incomingDocsProcessed,
        rejected: incomingDocsRejected,
        total: incomingDocsPending + incomingDocsProcessed + incomingDocsRejected,
      },
      journalEntriesCount,
      registryExtractsCount,
      holdersByType,
      topHolders,
      ...(periodFilter && {
        period: {
          startDate: options!.startDate,
          endDate: options!.endDate,
          transactionsInPeriod,
          newHoldersInPeriod,
        },
      }),
    };
  },

  /**
   * Список держателей эмитента с данными: баланс, залог, принято в залог, блокировка.
   */
  async getHolders(emitentId: number) {
    await this.findById(emitentId); // проверка существования эмитента

    const securities = await prisma.security.findMany({
      where: { emitentId },
      include: {
        holder: {
          include: { type: true, status: { select: { id: true, name: true } }, district: true },
        },
        emission: { include: { type: { select: { id: true, name: true } } } },
        block: true,
        pledgesOut: true,
      },
    });

    // «Принято в залог»: по эмитенту сумма pledgedQuantity, где держатель — залогополучатель (pledgee)
    const pledgesReceivedByHolder = await prisma.securityPledge.findMany({
      where: { security: { emitentId } },
      select: {
        pledgeeId: true,
        pledgedQuantity: true,
      },
    });
    const receivedMap: Record<number, number> = {};
    for (const p of pledgesReceivedByHolder) {
      receivedMap[p.pledgeeId] = (receivedMap[p.pledgeeId] ?? 0) + p.pledgedQuantity;
    }

    const holderMap = new Map<
      number,
      {
        holder: any;
        totalQuantity: number;
        totalBlocked: number;
        totalPledged: number;
        totalPledgedReceived: number;
        positions: Array<{
          emission: any;
          quantity: number;
          blocked: number;
          pledged: number;
          available: number;
        }>;
      }
    >();

    for (const s of securities) {
      const blocked = s.block?.quantity ?? 0;
      const pledged = s.pledgesOut.reduce((sum, p) => sum + p.pledgedQuantity, 0);
      const balance = calculateBalance(s.quantity, blocked, pledged);

      const existing = holderMap.get(s.holderId);
      const position = {
        emission: s.emission,
        quantity: s.quantity,
        blocked,
        pledged,
        available: balance.available,
      };
      if (!existing) {
        holderMap.set(s.holderId, {
          holder: s.holder,
          totalQuantity: s.quantity,
          totalBlocked: blocked,
          totalPledged: pledged,
          totalPledgedReceived: receivedMap[s.holderId] ?? 0,
          positions: [position],
        });
      } else {
        existing.totalQuantity += s.quantity;
        existing.totalBlocked += blocked;
        existing.totalPledged += pledged;
        existing.positions.push(position);
      }
    }

    // Добавляем totalPledgedReceived там, где держатель только залогополучатель (нет ценных бумаг эмитента)
    for (const [pledgeeId, qty] of Object.entries(receivedMap)) {
      const hid = Number(pledgeeId);
      if (!holderMap.has(hid)) {
        const holder = await prisma.holder.findUnique({
          where: { id: hid },
          include: { type: true, status: { select: { id: true, name: true } }, district: true },
        });
        if (holder) {
          holderMap.set(hid, {
            holder,
            totalQuantity: 0,
            totalBlocked: 0,
            totalPledged: 0,
            totalPledgedReceived: qty,
            positions: [],
          });
        }
      } else {
        const entry = holderMap.get(hid)!;
        entry.totalPledgedReceived = qty;
      }
    }

    let list = Array.from(holderMap.values()).map((entry) => {
      const totalBalance = calculateBalance(
        entry.totalQuantity,
        entry.totalBlocked,
        entry.totalPledged
      );
      return {
        ...entry.holder,
        balance: {
          total: totalBalance.total,
          blocked: entry.totalBlocked,
          pledged: entry.totalPledged,
          pledgedReceived: entry.totalPledgedReceived,
          available: totalBalance.available,
        },
        positions: entry.positions,
      };
    });

    list = list.sort((a, b) => a.name.localeCompare(b.name));

    return list;
  },
};