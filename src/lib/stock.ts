/** Stock rule from smart-inventory-management (Frontend/src/lib/utils.ts: getStatusFromQuantity). */
export type Status = 'Out of stock' | 'Low stock' | 'In stock'
export const LOW = 5
export const statusOf = (quantity: number): Status =>
  quantity <= 0 ? 'Out of stock' : quantity <= LOW ? 'Low stock' : 'In stock'
