/**
 * Статусы входящих документов с описаниями
 */

export enum DocumentStatus {
  PENDING = 'PENDING',
  PROCESSED = 'PROCESSED',
  REJECTED = 'REJECTED',
}

export interface DocumentStatusInfo {
  code: DocumentStatus;
  name: string;
  description: string;
  color: string; // Цвет для UI (опционально)
}

/**
 * Описания статусов входящих документов
 */
export const DOCUMENT_STATUS_INFO: Record<DocumentStatus, DocumentStatusInfo> = {
  [DocumentStatus.PENDING]: {
    code: DocumentStatus.PENDING,
    name: 'Ожидает обработки',
    description: 'Документ зарегистрирован в системе и ожидает обработки. Документ еще не привязан к транзакции.',
    color: 'warning', // желтый/оранжевый
  },
  [DocumentStatus.PROCESSED]: {
    code: DocumentStatus.PROCESSED,
    name: 'Обработан',
    description: 'Документ успешно обработан и привязан к транзакции. Операция по документу выполнена в реестре.',
    color: 'success', // зеленый
  },
  [DocumentStatus.REJECTED]: {
    code: DocumentStatus.REJECTED,
    name: 'Отклонен',
    description: 'Документ отклонен. Причины: несоответствие требованиям, недостающие данные, отказ эмитента или другие основания для отклонения.',
    color: 'error', // красный
  },
};

/**
 * Получить информацию о статусе документа
 */
export function getDocumentStatusInfo(status: string): DocumentStatusInfo | null {
  return DOCUMENT_STATUS_INFO[status as DocumentStatus] || null;
}

/**
 * Получить список всех статусов документов
 */
export function getAllDocumentStatuses(): DocumentStatusInfo[] {
  return Object.values(DOCUMENT_STATUS_INFO);
}

/**
 * Проверить, является ли статус валидным
 */
export function isValidDocumentStatus(status: string): boolean {
  return status in DOCUMENT_STATUS_INFO;
}
