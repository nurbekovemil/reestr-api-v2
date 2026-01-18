export interface SecurityBalance {
  total: number;      // Всего акций
  blocked: number;    // Заблокировано
  pledged: number;    // В залоге (отдано)
  available: number;  // Доступно для операций
}

export function calculateBalance(
  quantity: number,
  blockedQty = 0,
  pledgedQty = 0
): SecurityBalance {
  const available = Math.max(0, quantity - blockedQty - pledgedQty);
  
  return {
    total: quantity,
    blocked: blockedQty,
    pledged: pledgedQty,
    available,
  };
}