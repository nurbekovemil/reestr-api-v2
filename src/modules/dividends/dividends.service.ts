import { prisma } from '../../config/database';
import { CreateDividendInput } from './dividends.schema';
import { NotFoundError, BadRequestError } from '../../utils/errors';

export const dividendsService = {
  async create(data: CreateDividendInput, createdById?: number) {
    // Получить держателей по фильтрам
    let securities = await prisma.security.findMany({
      where: {
        emitentId: data.emitentId,
        emission: {
          typeId: data.emissionTypeId,
        },
      },
      include: {
        holder: {
          include: {
            type: true,
            district: true,
          },
        },
      },
    });

    // Фильтр по типу держателя (если указан)
    if (data.holderTypeId != null) {
      securities = securities.filter((s) => s.holder.typeId === data.holderTypeId);
    }

    // Фильтр по региону если указан
    if (data.districtId) {
      securities = securities.filter((s) => s.holder.districtId === data.districtId);
    }

    if (securities.length === 0) {
      throw new BadRequestError('Акционеры не найдены по указанным критериям');
    }

    // Рассчитать суммы
    const amountShare = securities.reduce(
      (sum, s) => sum + Number(s.quantity),
      0
    );
    const amountShareCredited = amountShare * data.sharePrice;
    let amountShareDebited = 0;
    let amountPay = 0;

    if (data.withTax) {
      amountShareDebited =
        ((data.percent || 0) / 100) * amountShareCredited;
      amountPay = amountShareCredited - amountShareDebited;
    } else {
      amountPay = amountShareCredited;
    }

    // Создать дивиденд (поле type используется только в расчётах, в БД не хранится)
    const dividend = await prisma.dividend.create({
      data: {
        title: data.title,
        emitentId: data.emitentId,
        withTax: data.withTax,
        sharePrice: data.sharePrice,
        percent: data.percent ?? null,
        amountShare,
        amountShareCredited,
        amountShareDebited,
        amountPay,
        monthYear: data.monthYear,
        dateCloseReestr: new Date(data.dateCloseReestr),
        createdById: createdById ?? null,
      },
    });

    // Создать транзакции дивидендов для каждого держателя
    const dividendTransactions = await Promise.all(
      securities.map((security) => {
        const shareCount = security.quantity;
        const shareCredited = shareCount * data.sharePrice;
        let shareDebited = 0;
        let holderAmountPay = 0;

        if (data.withTax) {
          shareDebited = ((data.percent || 0) / 100) * shareCredited;
          holderAmountPay = shareCredited - shareDebited;
        } else {
          holderAmountPay = shareCredited;
        }

        return prisma.dividendTransaction.create({
          data: {
            dividendId: dividend.id,
            holderId: security.holder.id,
            shareCount,
            percent: data.percent ?? null,
            shareCredited,
            shareDebited,
            amountPay: holderAmountPay,
          },
        });
      })
    );

    return {
      dividend,
      transactions: dividendTransactions,
    };
  },

  async findAll(query?: {
    emitentId?: number;
    holderId?: number;
    startDate?: Date;
    endDate?: Date;
  }) {
    const where = {
      ...(query?.emitentId && { emitentId: query.emitentId }),
      ...(query?.holderId && {
        transactions: {
          some: { holderId: query.holderId },
        },
      }),
      ...(query?.startDate &&
        query?.endDate && {
          dateCloseReestr: {
            gte: query.startDate,
            lte: query.endDate,
          },
        }),
    };

    const includeForHolder = query?.holderId
      ? {
          emitent: {
            select: {
              id: true,
              fullName: true,
            },
          },
          transactions: {
            where: { holderId: query.holderId },
            include: {
              holder: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        }
      : {
          emitent: {
            select: {
              id: true,
              fullName: true,
            },
          },
        };

    return prisma.dividend.findMany({
      where,
      include: includeForHolder,
      orderBy: {
        dateCloseReestr: 'desc',
      },
    });
  },

  async findById(id: number) {
    const dividend = await prisma.dividend.findUnique({
      where: { id },
      include: {
        emitent: {
          select: {
            id: true,
            fullName: true,
          },
        },
        transactions: {
          include: {
            holder: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    if (!dividend) {
      throw new NotFoundError('Дивиденд не найден');
    }

    return dividend;
  },
};