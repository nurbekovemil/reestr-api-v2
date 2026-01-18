import { describe, it, expect, beforeEach, vi } from 'vitest';
import { transferStrategy } from '../../../../../src/modules/transactions/strategies/transfer.strategy';
import { BadRequestError } from '../../../../../src/utils/errors';

describe('TransferStrategy', () => {
  const mockTx = {
    security: {
      findUnique: vi.fn(),
      update: vi.fn(),
      upsert: vi.fn(),
    },
  } as any;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('validate', () => {
    it('should validate successfully with valid data', async () => {
      const data = {
        operationId: 1,
        emitentId: 1,
        emissionId: 1,
        holderFromId: 1,
        holderToId: 2,
        quantity: 100,
        contractDate: '2024-01-01T00:00:00Z',
      };

      await expect(
        transferStrategy.validate(data as any, {} as any)
      ).resolves.not.toThrow();
    });

    it('should throw error if holderFromId is missing', async () => {
      const data = {
        operationId: 1,
        emitentId: 1,
        emissionId: 1,
        holderToId: 2,
        quantity: 100,
        contractDate: '2024-01-01T00:00:00Z',
      };

      await expect(
        transferStrategy.validate(data as any, {} as any)
      ).rejects.toThrow(BadRequestError);
    });

    it('should throw error if holderToId is missing', async () => {
      const data = {
        operationId: 1,
        emitentId: 1,
        emissionId: 1,
        holderFromId: 1,
        quantity: 100,
        contractDate: '2024-01-01T00:00:00Z',
      };

      await expect(
        transferStrategy.validate(data as any, {} as any)
      ).rejects.toThrow(BadRequestError);
    });

    it('should throw error if holderFromId equals holderToId', async () => {
      const data = {
        operationId: 1,
        emitentId: 1,
        emissionId: 1,
        holderFromId: 1,
        holderToId: 1,
        quantity: 100,
        contractDate: '2024-01-01T00:00:00Z',
      };

      await expect(
        transferStrategy.validate(data as any, {} as any)
      ).rejects.toThrow(BadRequestError);
    });
  });

  describe('execute', () => {
    it('should transfer securities successfully', async () => {
      const data = {
        operationId: 1,
        emitentId: 1,
        emissionId: 1,
        holderFromId: 1,
        holderToId: 2,
        quantity: 100,
        contractDate: '2024-01-01T00:00:00Z',
      };

      const fromSecurity = {
        id: 1,
        quantity: 1000,
        block: null,
        pledgesOut: [],
      };

      const toSecurity = {
        id: 2,
        quantity: 100,
      };

      mockTx.security.findUnique = vi.fn().mockResolvedValue(fromSecurity);
      mockTx.security.update = vi.fn().mockResolvedValue(fromSecurity);
      mockTx.security.upsert = vi.fn().mockResolvedValue(toSecurity);

      const result = await transferStrategy.execute(data as any, mockTx);

      expect(mockTx.security.findUnique).toHaveBeenCalledWith({
        where: {
          holderId_emitentId_emissionId: {
            holderId: 1,
            emitentId: 1,
            emissionId: 1,
          },
        },
        include: {
          block: true,
          pledgesOut: true,
        },
      });

      expect(mockTx.security.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { quantity: { decrement: 100 } },
      });

      expect(result).toEqual(toSecurity);
    });

    it('should throw error if fromSecurity not found', async () => {
      const data = {
        operationId: 1,
        emitentId: 1,
        emissionId: 1,
        holderFromId: 1,
        holderToId: 2,
        quantity: 100,
        contractDate: '2024-01-01T00:00:00Z',
      };

      mockTx.security.findUnique = vi.fn().mockResolvedValue(null);

      await expect(
        transferStrategy.execute(data as any, mockTx)
      ).rejects.toThrow(BadRequestError);
    });

    it('should throw error if insufficient available quantity', async () => {
      const data = {
        operationId: 1,
        emitentId: 1,
        emissionId: 1,
        holderFromId: 1,
        holderToId: 2,
        quantity: 500,
        contractDate: '2024-01-01T00:00:00Z',
      };

      const fromSecurity = {
        id: 1,
        quantity: 1000,
        block: { quantity: 400 },
        pledgesOut: [{ pledgedQuantity: 200 }],
      };

      mockTx.security.findUnique = vi.fn().mockResolvedValue(fromSecurity);

      // available = 1000 - 400 - 200 = 400 < 500
      await expect(
        transferStrategy.execute(data as any, mockTx)
      ).rejects.toThrow(BadRequestError);
    });

    it('should handle existing security for recipient', async () => {
      const data = {
        operationId: 1,
        emitentId: 1,
        emissionId: 1,
        holderFromId: 1,
        holderToId: 2,
        quantity: 100,
        contractDate: '2024-01-01T00:00:00Z',
      };

      const fromSecurity = {
        id: 1,
        quantity: 1000,
        block: null,
        pledgesOut: [],
      };

      const existingToSecurity = {
        id: 2,
        quantity: 200,
      };

      mockTx.security.findUnique = vi.fn().mockResolvedValue(fromSecurity);
      mockTx.security.update = vi.fn().mockResolvedValue(fromSecurity);
      mockTx.security.upsert = vi.fn().mockResolvedValue({
        ...existingToSecurity,
        quantity: 300,
      });

      await transferStrategy.execute(data as any, mockTx);

      expect(mockTx.security.upsert).toHaveBeenCalledWith({
        where: {
          holderId_emitentId_emissionId: {
            holderId: 2,
            emitentId: 1,
            emissionId: 1,
          },
        },
        update: {
          quantity: { increment: 100 },
        },
        create: expect.any(Object),
      });
    });
  });
});