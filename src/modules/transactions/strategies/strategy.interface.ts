import { Prisma } from '@prisma/client';
import { CreateTransactionInput } from '../transactions.schema';

export interface TransactionStrategy {
  readonly supportedOperations: string[];

  validate(data: CreateTransactionInput, prisma: any): Promise<void>;
  execute(
    data: CreateTransactionInput,
    tx: Prisma.TransactionClient
  ): Promise<any | null>;
}