import { prisma } from '../../config/database';
import { NotFoundError, BadRequestError } from '../../utils/errors';

type CertificateStatus = 'VALID' | 'LOST' | 'CANCELLED' | 'REPLACED';

/**
 * Генерирует номер сертификата
 */
async function generateCertificateNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `CERT-${year}-`;

  const lastCertificate = await prisma.certificate.findFirst({
    where: {
      certificateNumber: {
        startsWith: prefix,
      },
    },
    orderBy: {
      certificateNumber: 'desc',
    },
  });

  let nextNumber = 1;
  if (lastCertificate) {
    const lastNumberStr = lastCertificate.certificateNumber.replace(prefix, '');
    const lastNumber = parseInt(lastNumberStr, 10);
    if (!isNaN(lastNumber)) {
      nextNumber = lastNumber + 1;
    }
  }

  return `${prefix}${nextNumber.toString().padStart(6, '0')}`;
}

export const certificatesService = {
  /**
   * Выдать сертификат
   */
  async issue(
    securityId: number,
    quantity: number,
    issueReason: string,
    receivedBy?: string,
    createdById?: number
  ) {
    const security = await prisma.security.findUnique({
      where: { id: securityId },
      include: {
        holder: true,
      },
    });

    if (!security) {
      throw new NotFoundError('Ценная бумага не найдена');
    }

    if (quantity > security.quantity) {
      throw new BadRequestError(
        `Количество сертификата превышает количество ценных бумаг`
      );
    }

    const certificateNumber = await generateCertificateNumber();

    return prisma.certificate.create({
      data: {
        certificateNumber,
        securityId,
        holderId: security.holderId,
        quantity,
        issueDate: new Date(),
        status: 'VALID',
        issueReason,
        receivedBy: receivedBy ?? null,
        createdById: createdById ?? null,
      },
      include: {
        security: {
          include: {
            emission: {
              include: {
                type: { select: { id: true, name: true } },
              },
            },
          },
        },
        holder: true,
      },
    });
  },

  /**
   * Погасить сертификат
   */
  async cancel(
    id: number,
    cancelReason: string,
    receivedBy?: string
  ) {
    const certificate = await prisma.certificate.findUnique({
      where: { id },
    });

    if (!certificate) {
      throw new NotFoundError('Сертификат не найден');
    }

    if (certificate.status !== 'VALID') {
      throw new BadRequestError('Сертификат уже погашен или утрачен');
    }

    return prisma.certificate.update({
      where: { id },
      data: {
        status: 'CANCELLED',
        cancelDate: new Date(),
        cancelReason,
        receivedBy: receivedBy ?? null,
      },
      include: {
        security: {
          include: {
            emission: {
              include: {
                type: { select: { id: true, name: true } },
              },
            },
          },
        },
        holder: true,
      },
    });
  },

  /**
   * Отметить сертификат как утраченный
   */
  async markAsLost(id: number) {
    const certificate = await prisma.certificate.findUnique({
      where: { id },
    });

    if (!certificate) {
      throw new NotFoundError('Сертификат не найден');
    }

    if (certificate.status !== 'VALID') {
      throw new BadRequestError('Сертификат уже погашен или утрачен');
    }

    return prisma.certificate.update({
      where: { id },
      data: {
        status: 'LOST',
        lostDate: new Date(),
      },
      include: {
        security: {
          include: {
            emission: {
              include: {
                type: { select: { id: true, name: true } },
              },
            },
          },
        },
        holder: true,
      },
    });
  },

  /**
   * Выдать новый сертификат взамен утраченного
   */
  async replaceLost(originalId: number, receivedBy?: string) {
    const original = await prisma.certificate.findUnique({
      where: { id: originalId },
      include: {
        security: true,
      },
    });

    if (!original) {
      throw new NotFoundError('Оригинальный сертификат не найден');
    }

    if (original.status !== 'LOST') {
      throw new BadRequestError('Сертификат не был отмечен как утраченный');
    }

    // Пометить оригинал как замененный
    await prisma.certificate.update({
      where: { id: originalId },
      data: {
        status: 'REPLACED',
      },
    });

    // Выдать новый сертификат
    return this.issue(
      original.securityId,
      original.quantity,
      `Выдан взамен утраченного сертификата ${original.certificateNumber}`,
      receivedBy
    );
  },

  /**
   * Получить все сертификаты
   */
  async findAll(query?: {
    holderId?: number;
    securityId?: number;
    status?: CertificateStatus;
    emitentId?: number;
  }) {
    const where = {
      ...(query?.holderId && { holderId: query.holderId }),
      ...(query?.securityId && { securityId: query.securityId }),
      ...(query?.status && { status: query.status }),
      ...(query?.emitentId && {
        security: {
          emitentId: query.emitentId,
        },
      }),
    };
    
    return prisma.certificate.findMany({
      where,
      include: {
        security: {
          include: {
            emission: {
              include: {
                type: { select: { id: true, name: true } },
              },
            },
          },
        },
        holder: true,
      },
      orderBy: {
        issueDate: 'desc',
      },
    });
  },

  /**
   * Получить сертификат по ID
   */
  async findById(id: number) {
    const certificate = await prisma.certificate.findUnique({
      where: { id },
      include: {
        security: {
          include: {
            emission: {
              include: {
                type: { select: { id: true, name: true } },
              },
            },
            emitent: {
              select: {
                id: true,
                fullName: true,
              },
            },
          },
        },
        holder: true,
      },
    });

    if (!certificate) {
      throw new NotFoundError('Сертификат не найден');
    }

    return certificate;
  },
};
