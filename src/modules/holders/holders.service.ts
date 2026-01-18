import { prisma } from '../../config/database';
import { CreateHolderInput, UpdateHolderInput } from './holders.schema';
import { NotFoundError, BadRequestError } from '../../utils/errors';

export const holdersService = {
  async findAll() {
    return prisma.holder.findMany({
      include: {
        type: true,
        status: true,
        district: true,
      },
      orderBy: { name: 'asc' },
    });
  },

  async findById(id: number) {
    const holder = await prisma.holder.findUnique({
      where: { id },
      include: {
        type: true,
        status: true,
        district: true,
      },
    });

    if (!holder) {
      throw new NotFoundError('Держатель не найден');
    }

    return holder;
  },

  async create(data: CreateHolderInput) {
    // Проверить существование типа
    await prisma.holderType.findUniqueOrThrow({
      where: { id: data.typeId },
    });

    if (data.statusId) {
      await prisma.holderStatus.findUniqueOrThrow({
        where: { id: data.statusId },
      });
    }

    if (data.districtId) {
      await prisma.holderDistrict.findUniqueOrThrow({
        where: { id: data.districtId },
      });
    }

    return prisma.holder.create({
      data: {
        name: data.name,
        actualAddress: data.actualAddress,
        legalAddress: data.legalAddress,
        phoneNumber: data.phoneNumber,
        email: data.email || null,
        passportType: data.passportType,
        passportNumber: data.passportNumber,
        passportAgency: data.passportAgency,
        inn: data.inn,
        typeId: data.typeId,
        statusId: data.statusId || null,
        districtId: data.districtId || null,
      },
      include: {
        type: true,
        status: true,
        district: true,
      },
    });
  },

  async update(id: number, data: UpdateHolderInput) {
    await this.findById(id); // Проверка существования

    // Проверить существование связанных сущностей если обновляются
    if (data.typeId) {
      await prisma.holderType.findUniqueOrThrow({
        where: { id: data.typeId },
      });
    }

    if (data.statusId) {
      await prisma.holderStatus.findUniqueOrThrow({
        where: { id: data.statusId },
      });
    }

    if (data.districtId) {
      await prisma.holderDistrict.findUniqueOrThrow({
        where: { id: data.districtId },
      });
    }

    return prisma.holder.update({
      where: { id },
      data: {
        ...data,
        email: data.email === '' ? null : data.email,
      },
      include: {
        type: true,
        status: true,
        district: true,
      },
    });
  },

  async delete(id: number) {
    const holder = await this.findById(id);

    // Проверить наличие ценных бумаг
    const hasSecurities = await prisma.security.count({
      where: { holderId: id },
    });

    if (hasSecurities > 0) {
      throw new BadRequestError(
        'Нельзя удалить держателя с ценными бумагами'
      );
    }

    return prisma.holder.delete({
      where: { id },
    });
  },

  async getSecurities(holderId: number, filters?: {
    startDate?: Date;
    endDate?: Date;
  }) {
    await this.findById(holderId);

    return prisma.security.findMany({
      where: {
        holderId,
        ...(filters?.startDate &&
          filters?.endDate && {
            purchasedDate: {
              gte: filters.startDate,
              lte: filters.endDate,
            },
          }),
      },
      include: {
        emission: {
          include: { type: true },
        },
        emitent: {
          select: {
            id: true,
            fullName: true,
          },
        },
        block: true,
        pledgesOut: true,
      },
    });
  },

  // Справочники
  async getTypes() {
    return prisma.holderType.findMany({ orderBy: { name: 'asc' } });
  },

  async createType(name: string) {
    return prisma.holderType.create({ data: { name } });
  },

  async updateType(id: number, name: string) {
    await prisma.holderType.findUniqueOrThrow({ where: { id } });
    return prisma.holderType.update({
      where: { id },
      data: { name },
    });
  },

  async deleteType(id: number) {
    const hasHolders = await prisma.holder.count({
      where: { typeId: id },
    });

    if (hasHolders > 0) {
      throw new BadRequestError(
        'Нельзя удалить тип, в котором есть держатели'
      );
    }

    return prisma.holderType.delete({ where: { id } });
  },

  async getStatuses() {
    return prisma.holderStatus.findMany({ orderBy: { name: 'asc' } });
  },

  async createStatus(name: string) {
    return prisma.holderStatus.create({ data: { name } });
  },

  async updateStatus(id: number, name: string) {
    await prisma.holderStatus.findUniqueOrThrow({ where: { id } });
    return prisma.holderStatus.update({
      where: { id },
      data: { name },
    });
  },

  async deleteStatus(id: number) {
    const hasHolders = await prisma.holder.count({
      where: { statusId: id },
    });

    if (hasHolders > 0) {
      throw new BadRequestError(
        'Нельзя удалить статус, в котором есть держатели'
      );
    }

    return prisma.holderStatus.delete({ where: { id } });
  },

  async getDistricts() {
    return prisma.holderDistrict.findMany({ orderBy: { name: 'asc' } });
  },

  async createDistrict(name: string) {
    return prisma.holderDistrict.create({ data: { name } });
  },

  async updateDistrict(id: number, name: string) {
    await prisma.holderDistrict.findUniqueOrThrow({ where: { id } });
    return prisma.holderDistrict.update({
      where: { id },
      data: { name },
    });
  },

  async deleteDistrict(id: number) {
    const hasHolders = await prisma.holder.count({
      where: { districtId: id },
    });

    if (hasHolders > 0) {
      throw new BadRequestError(
        'Нельзя удалить регион, в котором есть держатели'
      );
    }

    return prisma.holderDistrict.delete({ where: { id } });
  },
};