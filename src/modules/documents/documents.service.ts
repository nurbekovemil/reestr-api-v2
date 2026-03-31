import { prisma } from '../../config/database';
import {
  CreateDocumentInput,
  UpdateDocumentInput,
} from './documents.schema';
import { NotFoundError, BadRequestError } from '../../utils/errors';

async function generateIncomingNumber(emitentId: number, tx?: any): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `IN-${year}-`;
  const client = tx || prisma;

  const lastDocument = await client.document.findFirst({
    where: {
      emitentId,
      incomingNumber: { startsWith: prefix },
    },
    orderBy: { incomingNumber: 'desc' },
  });

  let nextNumber = 1;
  if (lastDocument) {
    const lastNumberStr = lastDocument.incomingNumber.replace(prefix, '');
    const lastNumber = parseInt(lastNumberStr, 10);
    if (!isNaN(lastNumber)) {
      nextNumber = lastNumber + 1;
    }
  }

  return `${prefix}${nextNumber.toString().padStart(6, '0')}`;
}

export const documentsService = {
  async findAll(query?: {
    emitentId?: number;
    status?: 'PENDING' | 'PROCESSED' | 'REJECTED';
    fromHolderId?: number;
    startDate?: Date;
    endDate?: Date;
  }) {
    const where = {
      ...(query?.emitentId && { emitentId: query.emitentId }),
      ...(query?.status && { status: query.status }),
      ...(query?.fromHolderId && { fromHolderId: query.fromHolderId }),
      ...(query?.startDate &&
        query?.endDate && {
          receivedDate: {
            gte: query.startDate,
            lte: query.endDate,
          },
        }),
    };

    return prisma.document.findMany({
      where,
      include: {
        emitent: {
          select: { id: true, fullName: true, shortName: true },
        },
        fromHolder: {
          select: { id: true, name: true },
        },
        transaction: {
          select: { id: true, operation: { select: { name: true } } },
        },
      },
      orderBy: { receivedDate: 'desc' },
    });
  },

  async findById(id: number) {
    const document = await prisma.document.findUnique({
      where: { id },
      include: {
        emitent: {
          select: { id: true, fullName: true, shortName: true },
        },
        fromHolder: true,
        transaction: {
          include: {
            operation: true,
            emitent: { select: { id: true, fullName: true } },
          },
        },
      },
    });

    if (!document) {
      throw new NotFoundError('Документ не найден');
    }

    return document;
  },

  async create(data: CreateDocumentInput, createdById?: number) {
    await prisma.emitent.findUniqueOrThrow({ where: { id: data.emitentId } });

    if (data.fromHolderId) {
      await prisma.holder.findUniqueOrThrow({ where: { id: data.fromHolderId } });
    }

    const incomingNumber = await generateIncomingNumber(data.emitentId);

    const existingDoc = await prisma.document.findUnique({
      where: { emitentId_incomingNumber: { emitentId: data.emitentId, incomingNumber } },
    });

    if (existingDoc) {
      throw new BadRequestError(`Документ с номером ${incomingNumber} уже существует для данного эмитента`);
    }

    try {
      return await prisma.document.create({
        data: {
          emitentId: data.emitentId,
          incomingNumber,
          documentName: data.documentName,
          receivedDate: data.receivedDate ? new Date(data.receivedDate) : new Date(),
          fromHolderId: data.fromHolderId ?? null,
          content: data.content ?? null,
          status: 'PENDING',
          createdById: createdById ?? null,
        },
        include: {
          emitent: { select: { id: true, fullName: true, shortName: true } },
          fromHolder: { select: { id: true, name: true } },
        },
      });
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new BadRequestError(`Документ с номером ${incomingNumber} уже существует для данного эмитента`);
      }
      throw error;
    }
  },

  async update(id: number, data: UpdateDocumentInput) {
    await this.findById(id);

    const updateData: any = {
      ...(data.status && { status: data.status }),
      ...(data.processedDate && { processedDate: new Date(data.processedDate) }),
      ...(data.outgoingNumber && { outgoingNumber: data.outgoingNumber }),
      ...(data.processedBy && { processedBy: data.processedBy }),
    };

    if (data.status === 'PROCESSED' && !data.processedDate) {
      updateData.processedDate = new Date();
    }

    return prisma.document.update({
      where: { id },
      data: updateData,
      include: {
        emitent: { select: { id: true, fullName: true, shortName: true } },
        fromHolder: { select: { id: true, name: true } },
        transaction: {
          select: { id: true, operation: { select: { name: true } } },
        },
      },
    });
  },

};
