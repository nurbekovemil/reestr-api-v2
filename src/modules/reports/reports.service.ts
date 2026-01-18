import { prisma } from '../../config/database';
import { calculateBalance } from '../../utils/balance';
import { NotFoundError } from '../../utils/errors';

export const reportsService = {
  // Выписка из реестра
  async getRegistryExtract(emitentId: number, options?: {
    emissionTypeId?: number;
    emissionId?: number;
    minPercent?: number;
  }) {
    await prisma.emitent.findUniqueOrThrow({ where: { id: emitentId } });

    const securities = await prisma.security.findMany({
      where: {
        emitentId,
        ...(options?.emissionId && { emissionId: options.emissionId }),
        ...(options?.emissionTypeId && {
          emission: {
            typeId: options.emissionTypeId,
          },
        }),
      },
      include: {
        holder: {
          include: {
            district: true,
          },
        },
        emission: {
          include: {
            type: true,
          },
        },
        block: true,
        pledgesOut: true,
      },
    });

    const totalQuantity = securities.reduce((sum, s) => sum + s.quantity, 0);

    if (totalQuantity === 0) {
      return [];
    }

    const result = securities
      .map((security) => {
        const emission = security.emission;
        const holder = security.holder;
        const blocked = security.block?.quantity ?? 0;
        const pledged = security.pledgesOut.reduce(
          (sum, p) => sum + p.pledgedQuantity,
          0
        );
        const balance = calculateBalance(security.quantity, blocked, pledged);

        const percentage =
          totalQuantity > 0 ? (security.quantity * 100) / totalQuantity : 0;
        const isPreferred = emission.typeId === 2; // 2 = Привилегированные

        return {
          id: security.id,
          holderId: holder.id,
          holderName: holder.name,
          country: holder.district?.name,
          commonQuantity: isPreferred ? 0 : security.quantity,
          commonNominal: isPreferred ? 0 : security.quantity * Number(emission.nominal),
          preferredQuantity: isPreferred ? security.quantity : 0,
          preferredNominal: isPreferred
            ? security.quantity * Number(emission.nominal)
            : 0,
          percentage: Number(percentage.toFixed(6)),
          balance: {
            total: balance.total,
            blocked: balance.blocked,
            pledged: balance.pledged,
            available: balance.available,
          },
        };
      })
      .filter((item) => {
        if (options?.minPercent) {
          return item.percentage >= options.minPercent;
        }
        return true;
      });

    return result;
  },

  // Реестр собственников
  async getOwnersRegistry(emitentId: number, options?: {
    emissionId?: number;
    minPercent?: number;
  }) {
    const extract = await this.getRegistryExtract(emitentId, {
      emissionId: options?.emissionId,
      minPercent: options?.minPercent,
    });

    // Дополнить паспортными данными
    const holders = await prisma.holder.findMany({
      where: {
        id: { in: extract.map((e) => e.holderId) },
      },
      select: {
        id: true,
        passportType: true,
        passportNumber: true,
        passportAgency: true,
        actualAddress: true,
      },
    });

    const holdersMap = new Map(holders.map((h) => [h.id, h]));

    return extract.map((item) => {
      const holder = holdersMap.get(item.holderId);
      return {
        ...item,
        passport: holder
          ? `${holder.passportType || ''} ${holder.passportNumber || ''} ${holder.passportAgency || ''}`.trim()
          : '',
        address: holder?.actualAddress || '',
      };
    });
  },

  // Лицевой счет держателя
  async getHolderAccount(emitentId: number, holderId: number) {
    const emitent = await prisma.emitent.findUniqueOrThrow({
      where: { id: emitentId },
    });

    const holder = await prisma.holder.findUniqueOrThrow({
      where: { id: holderId },
      include: {
        type: true,
        status: true,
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
            type: true,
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

  // Квартальный отчет
  async getQuarterlyReport(options?: { year?: number; quarter?: number }) {
    let startDate: Date | undefined;
    let endDate: Date | undefined;

    if (options?.year) {
      if (options.quarter && options.quarter > 0) {
        // Конкретный квартал
        const monthStart = (options.quarter - 1) * 3;
        const monthEnd = monthStart + 2;
        startDate = new Date(options.year, monthStart, 1);
        endDate = new Date(options.year, monthEnd + 1, 0, 23, 59, 59, 999);
      } else {
        // Весь год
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

    // Группировка по эмитенту, эмиссии и операции
    const grouped = new Map<string, any>();

    for (const tx of transactions) {
      const key = `${tx.emitentId}_${tx.emissionId}_${tx.operationId}_${tx.isExchange}`;
      if (!grouped.has(key)) {
        grouped.set(key, {
          emitentId: tx.emitentId,
          emitentName: tx.emitent.fullName,
          emissionId: tx.emissionId,
          emissionRegNumber: tx.emission.regNumber,
          operationId: tx.operationId,
          operationName: tx.operation.name,
          isExchange: tx.isExchange,
          count: 0,
          quantity: 0,
          amount: 0,
        });
      }

      const item = grouped.get(key)!;
      item.count++;
      item.quantity += tx.quantity;
      item.amount += Number(tx.amount || 0);
    }

    return Array.from(grouped.values());
  },

  // Dashboard
  async getDashboard() {
    const [holderCount, emitentCount, emissionCount] = await Promise.all([
      prisma.holder.count(),
      prisma.emitent.count(),
      prisma.emission.count(),
    ]);

    const emissions = await prisma.emission.findMany({
      include: {
        type: true,
      },
    });

    const totalVolumePrice = emissions.reduce((sum, e) => {
      return sum + Number(e.nominal) * e.startCount;
    }, 0);

    return {
      holderCount,
      emitentCount,
      emissionCount,
      totalVolumePrice,
    };
  },

  // Заблокированные ЦБ
  async getBlockedSecurities(emitentId: number) {
    const securities = await prisma.security.findMany({
      where: {
        emitentId,
        block: {
          isNot: null,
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

  // Заложенные ЦБ
  async getPledgedSecurities(emitentId: number) {
    const securities = await prisma.security.findMany({
      where: {
        emitentId,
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