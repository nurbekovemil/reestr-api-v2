// Константы для Security
export const SecurityType = {
  STOCK: 1,
  BOND: 2,
} as const;

export const SecurityStatus = {
  ACTIVE: 1,
  BLOCKED: 2,
  REDEEMED: 3,
  SUSPENDED: 4,
  DAMAGED: 5,
  SOLD: 6,
  DONATED: 7,
  LOST: 8,
} as const;

export const SecurityAttitude = {
  SHAREHOLDER: 1,
  TRUSTEE: 2,
  NOMINAL_HOLDER: 3,
} as const;

// Константы для EmissionType
export const EmissionType = {
  COMMON: 1, // Простые
  PREFERRED: 2, // Привилегированные
} as const;