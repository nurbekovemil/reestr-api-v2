import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  blockingStrategy,
  unblockingStrategy,
} from '../../../../../src/modules/transactions/strategies/blocking.strategy';
import { BadRequestError } from '../../../../../src/utils/errors';

describe('BlockingStrategy', () => {
  const mockTx = {
    security: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    securityBlock: {
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  } as any;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('blockingStrategy.validate', () => {
    it('should validate successfully', async () => {
      const data = {
        holderToId: 1,
        quantity: 100,
      };

      await expect(
        blockingStrategy.validate(data as any, {} as any)
      ).resolves.not.toThrow();
    });

    it('should throw error if holderToId is missing', async () => {
      const data = {
        quantity: 100,
      };

      await expect(
        blockingStrategy.validate(data as any, {} as any)
      ).rejects.toThrow(BadRequestError);
    });
  });

  describe('blockingStrategy.execute', () => {
    it('should create new block if not exists', async () => {
      const data = {
        emitentId: 1,
        emissionId: 1,
        holderToId: 1,
        quantity: 100,
        contractDate: '2024-01-01T00:00:00Z',
      };

      const security = {
        id: 1,
        quantity: 1000,
        block: null,
        pledgesOut: [],
      };

      mockTx.security.findUnique = vi.fn().mockResolvedValue(security);
      mockTx.securityBlock.create = vi.fn().mockResolvedValue({ id: 1 });
      mockTx.security.update = vi.fn().mockResolvedValue(security);

      await blockingStrategy.execute(data as any, mockTx);

      expect(mockTx.securityBlock.create).toHaveBeenCalledWith({
        data: {
          securityId: 1,
          quantity: 100,
          blockDate: new Date('2024-01-01T00:00:00Z'),
        },
      });

      expect(mockTx.security.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { quantity: { decrement: 100 } },
      });
    });

    it('should update existing block', async () => {
      const data = {
        emitentId: 1,
        emissionId: 1,
        holderToId: 1,
        quantity: 100,
        contractDate: '2024-01-01T00:00:00Z',
      };

      const security = {
        id: 1,
        quantity: 1000,
        block: { id: 1, quantity: 50 },
        pledgesOut: [],
      };

      mockTx.security.findUnique = vi.fn().mockResolvedValue(security);
      mockTx.securityBlock.update = vi.fn().mockResolvedValue(security.block);
      mockTx.security.update = vi.fn().mockResolvedValue(security);

      await blockingStrategy.execute(data as any, mockTx);

      expect(mockTx.securityBlock.update).toHaveBeenCalledWith({
        where: { securityId: 1 },
        data: {
          quantity: { increment: 100 },
        },
      });
    });
  });

  describe('unblockingStrategy.execute', () => {
    it('should remove block completely if all unblocked', async () => {
      const data = {
        emitentId: 1,
        emissionId: 1,
        holderToId: 1,
        quantity: 100,
        contractDate: '2024-01-01T00:00:00Z',
      };

      const security = {
        id: 1,
        quantity: 900,
        block: { id: 1, quantity: 100 },
      };

      mockTx.security.findUnique = vi.fn().mockResolvedValue(security);
      mockTx.securityBlock.delete = vi.fn().mockResolvedValue({});
      mockTx.security.update = vi.fn().mockResolvedValue(security);

      await unblockingStrategy.execute(data as any, mockTx);

      expect(mockTx.securityBlock.delete).toHaveBeenCalledWith({
        where: { securityId: 1 },
      });

      expect(mockTx.security.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { quantity: { increment: 100 } },
      });
    });

    it('should partially unblock', async () => {
      const data = {
        emitentId: 1,
        emissionId: 1,
        holderToId: 1,
        quantity: 50,
        contractDate: '2024-01-01T00:00:00Z',
      };

      const security = {
        id: 1,
        quantity: 900,
        block: { id: 1, quantity: 100 },
      };

      mockTx.security.findUnique = vi.fn().mockResolvedValue(security);
      mockTx.securityBlock.update = vi.fn().mockResolvedValue(security.block);
      mockTx.security.update = vi.fn().mockResolvedValue(security);

      await unblockingStrategy.execute(data as any, mockTx);

      expect(mockTx.securityBlock.update).toHaveBeenCalledWith({
        where: { securityId: 1 },
        data: {
          quantity: { decrement: 50 },
          unblockDate: new Date('2024-01-01T00:00:00Z'),
        },
      });
    });

    it('should throw error if block not found', async () => {
      const data = {
        emitentId: 1,
        emissionId: 1,
        holderToId: 1,
        quantity: 100,
        contractDate: '2024-01-01T00:00:00Z',
      };

      const security = {
        id: 1,
        quantity: 1000,
        block: null,
      };

      mockTx.security.findUnique = vi.fn().mockResolvedValue(security);

      await expect(
        unblockingStrategy.execute(data as any, mockTx)
      ).rejects.toThrow(BadRequestError);
    });
  });
});