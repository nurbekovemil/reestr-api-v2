import { prisma } from '../../config/database';
import { NotFoundError } from '../../utils/errors';

/**
 * Типы изменений в журнале
 */
export type JournalChangeType = 
  | 'EMITENT_CREATED'
  | 'EMITENT_UPDATED'
  | 'HOLDER_CREATED'
  | 'HOLDER_UPDATED'
  | 'EMISSION_CREATED'
  | 'EMISSION_UPDATED'
  | 'SECURITY_UPDATED';

/**
 * Создает запись в журнале изменений
 */
async function logChange(
  emitentId: number,
  title: string,
  changeType: JournalChangeType,
  oldValue: any,
  newValue: any,
  tx?: any,
  createdById?: number
) {
  const client = tx || prisma;
  return client.journal.create({
    data: {
      title,
      changeType,
      oldValue: oldValue ? JSON.parse(JSON.stringify(oldValue)) : null,
      newValue: newValue ? JSON.parse(JSON.stringify(newValue)) : null,
      emitentId,
      createdById: createdById ?? null,
    },
  });
}

/**
 * Сравнивает два значения с учетом типов
 */
function areValuesEqual(oldVal: any, newVal: any): boolean {
  // Если оба null/undefined
  if (oldVal == null && newVal == null) return true;
  if (oldVal == null || newVal == null) return false;
  
  // Даты
  if (oldVal instanceof Date && newVal instanceof Date) {
    return oldVal.getTime() === newVal.getTime();
  }
  
  // Объекты (но не массивы и не даты)
  if (typeof oldVal === 'object' && typeof newVal === 'object' && 
      !Array.isArray(oldVal) && !Array.isArray(newVal) &&
      !(oldVal instanceof Date) && !(newVal instanceof Date)) {
    // Сравниваем по JSON (для Decimal, BigInt и других объектов Prisma)
    return JSON.stringify(oldVal) === JSON.stringify(newVal);
  }
  
  // Простое сравнение для примитивов
  return oldVal === newVal;
}

/**
 * Сравнивает два объекта и возвращает только измененные поля
 */
function getChangedFields(oldData: any, newData: any): { oldValue: any; newValue: any } {
  const oldValue: any = {};
  const newValue: any = {};
  
  // Исключаем поля, которые не нужно логировать
  const excludeFields = [
    'createdAt', 
    'updatedAt', 
    'id',
    // Исключаем связанные объекты (они хранятся отдельно по ID)
    'type',
    'status', 
    'district',
    'emitent',
    'emission',
    'holder',
    'holderFrom',
    'holderTo',
    'block',
    'pledgesOut',
    'pledgesIn',
    'securities',
    'emissions',
    'holders',
    'transactions',
    'documents',
    'dividendTransactions'
  ];
  
  // Если oldData null (создание), возвращаем все поля newData (кроме исключенных)
  if (!oldData) {
    for (const key in newData) {
      if (excludeFields.includes(key)) continue;
      // Конвертируем Decimal и другие специальные типы в обычные значения
      const value = newData[key];
      if (value != null && typeof value === 'object' && 'toString' in value && typeof value.toString === 'function') {
        newValue[key] = value.toString();
      } else {
        newValue[key] = value;
      }
    }
    return { oldValue: null, newValue };
  }
  
  // Сравниваем изменения
  for (const key in newData) {
    if (excludeFields.includes(key)) continue;
    
    // Используем улучшенное сравнение
    if (!areValuesEqual(oldData[key], newData[key])) {
      // Конвертируем специальные типы Prisma
      const oldVal = oldData[key];
      const newVal = newData[key];
      
      if (oldVal != null && typeof oldVal === 'object' && 'toString' in oldVal && typeof oldVal.toString === 'function') {
        oldValue[key] = oldVal.toString();
      } else {
        oldValue[key] = oldVal;
      }
      
      if (newVal != null && typeof newVal === 'object' && 'toString' in newVal && typeof newVal.toString === 'function') {
        newValue[key] = newVal.toString();
      } else {
        newValue[key] = newVal;
      }
    }
  }
  
  return { oldValue, newValue };
}

export const journalService = {
  /**
   * Логирует создание эмитента
   */
  async logEmitentCreated(emitentId: number, emitentData: any, tx?: any, createdById?: number) {
    return logChange(emitentId, `Создан эмитент: ${emitentData.fullName}`, 'EMITENT_CREATED', null, emitentData, tx, createdById);
  },

  /**
   * Логирует обновление эмитента
   */
  async logEmitentUpdated(emitentId: number, oldData: any, newData: any, tx?: any, createdById?: number) {
    const { oldValue, newValue } = getChangedFields(oldData, newData);
    if (Object.keys(newValue).length > 0) {
      return logChange(emitentId, `Обновлен эмитент: ${newData.fullName || oldData.fullName}`, 'EMITENT_UPDATED', oldValue, newValue, tx, createdById);
    }
  },

  /**
   * Логирует создание держателя
   */
  async logHolderCreated(emitentId: number, holderData: any, tx?: any, createdById?: number) {
    return logChange(emitentId, `Создан держатель: ${holderData.name}`, 'HOLDER_CREATED', null, holderData, tx, createdById);
  },

  /**
   * Логирует обновление держателя
   */
  async logHolderUpdated(emitentId: number, oldData: any, newData: any, tx?: any, createdById?: number) {
    const { oldValue, newValue } = getChangedFields(oldData, newData);
    if (Object.keys(newValue).length > 0) {
      return logChange(emitentId, `Обновлен держатель: ${newData.name || oldData.name}`, 'HOLDER_UPDATED', oldValue, newValue, tx, createdById);
    }
  },

  /**
   * Логирует создание эмиссии
   */
  async logEmissionCreated(emitentId: number, emissionData: any, tx?: any, createdById?: number) {
    return logChange(emitentId, `Создана эмиссия: ${emissionData.regNumber || 'без номера'}`, 'EMISSION_CREATED', null, emissionData, tx, createdById);
  },

  /**
   * Логирует обновление эмиссии
   */
  async logEmissionUpdated(emitentId: number, oldData: any, newData: any, tx?: any, createdById?: number) {
    const { oldValue, newValue } = getChangedFields(oldData, newData);
    if (Object.keys(newValue).length > 0) {
      return logChange(emitentId, `Обновлена эмиссия: ${newData.regNumber || oldData.regNumber || 'без номера'}`, 'EMISSION_UPDATED', oldValue, newValue, tx, createdById);
    }
  },

  /**
   * Получить журнал изменений для эмитента
   */
  async getJournal(emitentId: number, query?: {
    changeType?: JournalChangeType;
    startDate?: Date;
    endDate?: Date;
  }) {
    const where: any = {
      emitentId,
      ...(query?.changeType && { changeType: query.changeType }),
      ...(query?.startDate &&
        query?.endDate && {
          createdAt: {
            gte: query.startDate,
            lte: query.endDate,
          },
        }),
    };

    return prisma.journal.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  },

  /**
   * Получить запись журнала по ID
   */
  async getJournalEntry(id: number) {
    const entry = await prisma.journal.findUnique({
      where: { id },
      include: {
        emitent: {
          select: {
            id: true,
            fullName: true,
          },
        },
      },
    });

    if (!entry) {
      throw new NotFoundError('Запись журнала не найдена');
    }

    return entry;
  },
};
