import { describe, it, expect, beforeEach, vi } from 'vitest';
import { emissionStrategy } from '../../../../../src/modules/transactions/strategies/emission.strategy';
import { BadRequestError } from '../../../../../src/utils/errors';

describe('EmissionStrategy', () => {
  const mockTx = {
    emission: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    security: {
      upsert: vi.fn(),
    },
  } as any;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('validate', () => {
    it('should validate successfully', async () => {
      const data = {
        holderToId: 1,
        quantity: 100,
      };

      await expect(
        emissionStrategy.validate(data as any, {} as any)
      ).resolves.not.toThrow();
    });

    it('should throw error if holderToId is missing', async () => {
      const data = {
        quantity: 100,
      };

      await expect(
        emissionStrategy.validate(data as any, {} as any)
      ).rejects.toThrow(BadRequestError);
    });
  });

  describe('execute', () => {
    it('should create security from emission', async () => {
      const data = {
        emitentId: 1,
        emissionId: 1,
        holderToId: 1,
        quantity: 500,
        contractDate: '2024-01-01T00:00:00Z',
      };

      const emission = {
        id: 1,
        count: 10000,
      };

      const security = {
        id: 1,
        quantity: 500,
      };

      mockTx.emission.findUnique = vi.fn().mockResolvedValue(emission);
      mockTx.emission.update = vi.fn().mockResolvedValue({
        ...emission,
        count: 9500,
      });
      mockTx.security.upsert = vi.fn().mockResolvedValue(security);

      const result = await emissionStrategy.execute(data as any, mockTx);

      expect(mockTx.emission.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { count: { decrement: 500 } },
      });

      expect(mockTx.security.upsert).toHaveBeenCalled();
      expect(result).toEqual(security);
    });

    it('should throw error if emission not found', async () => {
      const data = {
        emitentId: 1,
        emissionId: 1,
        holderToId: 1,
        quantity: 100,
        contractDate: '2024-01-01T00:00:00Z',
      };

      mockTx.emission.findUnique = vi.fn().mockResolvedValue(null);

      await expect(
        emissionStrategy.execute(data as any, mockTx)
      ).rejects.toThrow(BadRequestError);
    });

    it('should throw error if insufficient emission count', async () => {
      const data = {
        emitentId: 1,
        emissionId: 1,
        holderToId: 1,
        quantity: 1000,
        contractDate: '2024-01-01T00:00:00Z',
      };

      const emission = {
        id: 1,
        count: 500, // Меньше чем требуется
      };

      mockTx.emission.findUnique = vi.fn().mockResolvedValue(emission);

      await expect(
        emissionStrategy.execute(data as any, mockTx)
      ).rejects.toThrow(BadRequestError);
    });
  });
});