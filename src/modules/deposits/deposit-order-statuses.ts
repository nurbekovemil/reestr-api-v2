/**
 * Статусы сводных приказов на депонирование с описаниями
 */

export enum DepositOrderStatus {
  PENDING = 'PENDING',
  PROCESSED = 'PROCESSED',
  REJECTED = 'REJECTED',
}

export interface DepositOrderStatusInfo {
  code: DepositOrderStatus;
  name: string;
  description: string;
  color: string;
}

/**
 * Описания статусов сводных приказов
 */
export const DEPOSIT_ORDER_STATUS_INFO: Record<DepositOrderStatus, DepositOrderStatusInfo> = {
  [DepositOrderStatus.PENDING]: {
    code: DepositOrderStatus.PENDING,
    name: 'Ожидает обработки',
    description: 'Сводный приказ на депонирование создан и ожидает обработки. Операции депонирования еще не выполнены, транзакции не созданы.',
    color: 'warning',
  },
  [DepositOrderStatus.PROCESSED]: {
    code: DepositOrderStatus.PROCESSED,
    name: 'Обработан',
    description: 'Сводный приказ обработан. Все операции депонирования из приказа выполнены, транзакции созданы. В каждом элементе приказа указан результат выполнения (+/-).',
    color: 'success',
  },
  [DepositOrderStatus.REJECTED]: {
    code: DepositOrderStatus.REJECTED,
    name: 'Отклонен',
    description: 'Сводный приказ отклонен. Операции не выполнены. Причины: несоответствие требованиям, ошибки в данных или отказ депозитария.',
    color: 'error',
  },
};

/**
 * Получить информацию о статусе приказа
 */
export function getDepositOrderStatusInfo(status: string): DepositOrderStatusInfo | null {
  return DEPOSIT_ORDER_STATUS_INFO[status as DepositOrderStatus] || null;
}

/**
 * Получить список всех статусов приказов
 */
export function getAllDepositOrderStatuses(): DepositOrderStatusInfo[] {
  return Object.values(DEPOSIT_ORDER_STATUS_INFO);
}

/**
 * Проверить, является ли статус валидным
 */
export function isValidDepositOrderStatus(status: string): boolean {
  return status in DEPOSIT_ORDER_STATUS_INFO;
}
