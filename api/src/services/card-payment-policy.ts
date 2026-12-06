import { AppError } from '../utils/app-error.js'

export function getLatestCardPayment<T extends { method: string }>(
  payments: readonly T[],
): T {
  const latestCardPayment = payments.find(
    (payment) => payment.method === 'CREDIT_CARD',
  )

  if (
    !latestCardPayment ||
    payments.some((payment) => payment.method !== 'CREDIT_CARD')
  ) {
    throw new AppError(
      409,
      'Este pedido não foi criado exclusivamente para pagamento com cartão.',
    )
  }

  return latestCardPayment
}
