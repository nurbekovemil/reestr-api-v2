import { prisma } from '../../../config/database';
import { TransactionStrategy } from './strategy.interface';
import { transferStrategy } from './transfer.strategy';
import { blockingStrategy, unblockingStrategy } from './blocking.strategy';
import { pledgeStrategy, unpledgeStrategy } from './pledge.strategy';
import { emissionStrategy } from './emission.strategy';
import { redemptionStrategy } from './redemption.strategy';
import { nominalDepositStrategy } from './nominal-deposit.strategy';
import { trustManagementStrategy } from './trust-management.strategy';
import { conversionStrategy } from './conversion.strategy';
import { splitConsolidationStrategy } from './split-consolidation.strategy';
import { BadRequestError } from '../../../utils/errors';

class StrategyRegistry {
  private strategies: Map<number, TransactionStrategy> = new Map();
  private initialized = false;

  async initialize() {
    if (this.initialized) return;

    // Получить все операции из БД
    const operations = await prisma.transactionOperation.findMany();

    // Регистрировать стратегии
    const allStrategies = [
      transferStrategy,
      blockingStrategy,
      unblockingStrategy,
      pledgeStrategy,
      unpledgeStrategy,
      emissionStrategy,
      redemptionStrategy,
      nominalDepositStrategy,
      trustManagementStrategy,
      conversionStrategy,
      splitConsolidationStrategy,
    ];

    for (const strategy of allStrategies) {
      for (const operationCode of strategy.supportedOperations) {
        const operation = operations.find((op) => op.code === operationCode);
        if (operation) {
          this.strategies.set(operation.id, strategy);
        }
      }
    }

    this.initialized = true;
  }

  getStrategy(operationId: number): TransactionStrategy {
    const strategy = this.strategies.get(operationId);
    if (!strategy) {
      throw new BadRequestError(`Неизвестный тип операции: ${operationId}`);
    }
    return strategy;
  }
}

export const strategyRegistry = new StrategyRegistry();