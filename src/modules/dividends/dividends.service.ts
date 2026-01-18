import { prisma } from '../../config/database';
import { CreateDividendInput } from './dividends.schema';
import { NotFoundError, BadRequestError } from '../../utils/errors';

export const dividendsService = {
  async create(data: CreateDividendInput) {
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

    // Фильтр по типу держателя
    securities = securities.filter((s) => s.holder.typeId === data.holderTypeId);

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

    if (data.type === 1) {
      // С удержанием налога
      amountShareDebited =
        ((data.percent || 0) / 100) * amountShareCredited;
      amountPay = amountShareCredited - amountShareDebited;
    } else {
      // Без удержания
      amountPay = amountShareCredited;
    }

    // Создать дивиденд
    const dividend = await prisma.dividend.create({
      data: {
        title: data.title,
        type: data.type,
        emitentId: data.emitentId,
        sharePrice: data.sharePrice,
        percent: data.percent ?? null,
        amountShare,
        amountShareCredited,
        amountShareDebited,
        amountPay,
        monthYear: data.monthYear,
        dateCloseReestr: new Date(data.dateCloseReestr),
      },
    });

    // Создать транзакции дивидендов для каждого держателя
    const dividendTransactions = await Promise.all(
      securities.map((security) => {
        const shareCount = security.quantity;
        const shareCredited = shareCount * data.sharePrice;
        let shareDebited = 0;
        let holderAmountPay = 0;

        if (data.type === 1) {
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
    startDate?: Date;
    endDate?: Date;
  }) {
    return prisma.dividend.findMany({
      where: {
        ...(query?.emitentId && { emitentId: query.emitentId }),
        ...(query?.startDate &&
          query?.endDate && {
            dateCloseReestr: {
              gte: query.startDate,
              lte: query.endDate,
            },
          }),
      },
      include: {
        emitent: {
          select: {
            id: true,
            fullName: true,
          },
        },
      },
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