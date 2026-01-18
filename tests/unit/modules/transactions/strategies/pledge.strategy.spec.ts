import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  pledgeStrategy,
  unpledgeStrategy,
} from '../../../../../src/modules/transactions/strategies/pledge.strategy';
import { BadRequestError } from '../../../../../src/utils/errors';

describe('PledgeStrategy', () => {
  const mockTx = {
    security: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    securityPledge: {
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  } as any;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('pledgeStrategy.validate', () => {
    it('should validate successfully', async () => {
      const data = {
        holderFromId: 1,
        holderToId: 2,
        quantity: 100,
      };

      await expect(
        pledgeStrategy.validate(data as any, {} as any)
      ).resolves.not.toThrow();
    });

    it('should throw error if holderFromId equals holderToId', async () => {
      const data = {
        holderFromId: 1,
        holderToId: 1,
        quantity: 100,
      };

      await expect(
        pledgeStrategy.validate(data as any, {} as any)
      ).rejects.toThrow(BadRequestError);
    });
  });

  describe('pledgeStrategy.execute', () => {
    it('should create new pledge', async () => {
      const data = {
        emitentId: 1,
        emissionId: 1,
        holderFromId: 1,
        holderToId: 2,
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
      mockTx.securityPledge.findFirst = vi.fn().mockResolvedValue(null);
      mockTx.securityPledge.create = vi.fn().mockResolvedValue({ id: 1 });
      mockTx.security.update = vi.fn().mockResolvedValue(security);

      await pledgeStrategy.execute(data as any, mockTx);

      expect(mockTx.securityPledge.create).toHaveBeenCalled();
      expect(mockTx.security.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { quantity: { decrement: 100 } },
      });
    });

    it('should update existing pledge', async () => {
      const data = {
        emitentId: 1,
        emissionId: 1,
        holderFromId: 1,
        holderToId: 2,
        quantity: 100,
        contractDate: '2024-01-01T00:00:00Z',
      };

      const security = {
        id: 1,
        quantity: 1000,
        block: null,
        pledgesOut: [],
      };

      const existingPledge = {
        id: 1,
        pledgedQuantity: 200,
      };

      mockTx.security.findUnique = vi.fn().mockResolvedValue(security);
      mockTx.securityPledge.findFirst = vi.fn().mockResolvedValue(existingPledge);
      mockTx.securityPledge.update = vi.fn().mockResolvedValue(existingPledge);
      mockTx.security.update = vi.fn().mockResolvedValue(security);

      await pledgeStrategy.execute(data as any, mockTx);

      expect(mockTx.securityPledge.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: {
          pledgedQuantity: { increment: 100 },
        },
      });
    });
  });

  describe('unpledgeStrategy.execute', () => {
    it('should remove pledge completely', async () => {
      const data = {
        emitentId: 1,
        emissionId: 1,
        holderFromId: 1,
        holderToId: 2,
        quantity: 100,
        contractDate: '2024-01-01T00:00:00Z',
      };

      const security = {
        id: 1,
        quantity: 900,
      };

      const pledge = {
        id: 1,
        pledgedQuantity: 100,
      };

      mockTx.security.findUnique = vi.fn().mockResolvedValue(security);
      mockTx.securityPledge.findFirst = vi.fn().mockResolvedValue(pledge);
      mockTx.securityPledge.delete = vi.fn().mockResolvedValue({});
      mockTx.security.update = vi.fn().mockResolvedValue(security);

      await unpledgeStrategy.execute(data as any, mockTx);

      expect(mockTx.securityPledge.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });

      expect(mockTx.security.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { quantity: { increment: 100 } },
      });
    });

    it('should partially unpledge', async () => {
      const data = {
        emitentId: 1,
        emissionId: 1,
        holderFromId: 1,
        holderToId: 2,
        quantity: 50,
        contractDate: '2024-01-01T00:00:00Z',
      };

      const security = {
        id: 1,
        quantity: 900,
      };

      const pledge = {
        id: 1,
        pledgedQuantity: 200,
      };

      mockTx.security.findUnique = vi.fn().mockResolvedValue(security);
      mockTx.securityPledge.findFirst = vi.fn().mockResolvedValue(pledge);
      mockTx.securityPledge.update = vi.fn().mockResolvedValue(pledge);
      mockTx.security.update = vi.fn().mockResolvedValue(security);

      await unpledgeStrategy.execute(data as any, mockTx);

      expect(mockTx.securityPledge.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: {
          pledgedQuantity: { decrement: 50 },
        },
      });
    });

    it('should throw error if pledge not found', async () => {
      const data = {
        emitentId: 1,
        emissionId: 1,
        holderFromId: 1,
        holderToId: 2,
        quantity: 100,
        contractDate: '2024-01-01T00:00:00Z',
      };

      const security = {
        id: 1,
        quantity: 1000,
      };

      mockTx.security.findUnique = vi.fn().mockResolvedValue(security);
      mockTx.securityPledge.findFirst = vi.fn().mockResolvedValue(null);

      await expect(
        unpledgeStrategy.execute(data as any, mockTx)
      ).rejects.toThrow(BadRequestError);
    });
  });
});