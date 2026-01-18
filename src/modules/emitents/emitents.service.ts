import { prisma } from '../../config/database';
import { CreateEmitentInput, UpdateEmitentInput } from './emitents.schema';
import { NotFoundError, BadRequestError } from '../../utils/errors';

export const emitentsService = {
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
          include: { type: true },
        },
      },
    });

    if (!emitent) {
      throw new NotFoundError('Эмитент не найден');
    }

    return emitent;
  },

  async create(data: CreateEmitentInput) {
    return prisma.emitent.create({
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
      },
    });
  },

  async update(id: number, data: UpdateEmitentInput) {
    await this.findById(id); // Проверка существования

    return prisma.emitent.update({
      where: { id },
      data: {
        ...data,
        email: data.email === '' ? null : data.email,
        contractDate: data.contractDate ? new Date(data.contractDate) : undefined,
      },
    });
  },

  async delete(id: number) {
    const emitent = await this.findById(id);

    // Проверить наличие связанных данных
    const hasSecurities = await prisma.security.count({
      where: { emitentId: id },
    });

    if (hasSecurities > 0) {
      throw new BadRequestError('Нельзя удалить эмитента с ценными бумагами');
    }

    return prisma.emitent.delete({
      where: { id },
    });
  },
};