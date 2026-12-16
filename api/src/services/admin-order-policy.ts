export type OperationalOrderStatus = 'PAID' | 'PROCESSING' | 'COMPLETED'

export function canTransitionAdminOrderStatus(
  current: OperationalOrderStatus,
  next: OperationalOrderStatus,
) {
  return (
    (current === 'PAID' && next === 'PROCESSING') ||
    (current === 'PROCESSING' && next === 'COMPLETED')
  )
}
