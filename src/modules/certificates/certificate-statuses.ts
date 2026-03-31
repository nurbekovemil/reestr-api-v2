/**
 * Статусы сертификатов с описаниями
 */

export enum CertificateStatus {
  VALID = 'VALID',
  LOST = 'LOST',
  CANCELLED = 'CANCELLED',
  REPLACED = 'REPLACED',
}

export interface CertificateStatusInfo {
  code: CertificateStatus;
  name: string;
  description: string;
  color: string;
}

/**
 * Описания статусов сертификатов
 */
export const CERTIFICATE_STATUS_INFO: Record<CertificateStatus, CertificateStatusInfo> = {
  [CertificateStatus.VALID]: {
    code: CertificateStatus.VALID,
    name: 'Действителен',
    description: 'Сертификат выдан и действителен. Держатель имеет действующий сертификат на указанное количество ценных бумаг.',
    color: 'success',
  },
  [CertificateStatus.LOST]: {
    code: CertificateStatus.LOST,
    name: 'Утрачен',
    description: 'Сертификат утрачен (утерян держателем). Может быть выдан новый сертификат взамен утраченного после соответствующей процедуры.',
    color: 'warning',
  },
  [CertificateStatus.CANCELLED]: {
    code: CertificateStatus.CANCELLED,
    name: 'Погашен',
    description: 'Сертификат погашен. Причины погашения могут включать: обмен на новый сертификат, передачу ценных бумаг, погашение акций эмитентом и т.д.',
    color: 'error',
  },
  [CertificateStatus.REPLACED]: {
    code: CertificateStatus.REPLACED,
    name: 'Заменен',
    description: 'Сертификат был заменен новым. Применяется к утраченным сертификатам, взамен которых был выдан новый дубликат.',
    color: 'info',
  },
};

/**
 * Получить информацию о статусе сертификата
 */
export function getCertificateStatusInfo(status: string): CertificateStatusInfo | null {
  return CERTIFICATE_STATUS_INFO[status as CertificateStatus] || null;
}

/**
 * Получить список всех статусов сертификатов
 */
export function getAllCertificateStatuses(): CertificateStatusInfo[] {
  return Object.values(CERTIFICATE_STATUS_INFO);
}

/**
 * Проверить, является ли статус валидным
 */
export function isValidCertificateStatus(status: string): boolean {
  return status in CERTIFICATE_STATUS_INFO;
}
