import { AppError } from '../utils/app-error.js'

type DecimalValue = { toNumber(): number } | null
export type OrderPaymentMethod = 'PIX' | 'CREDIT_CARD'

export function getEffectivePrice(
  pricePix: DecimalValue,
  priceCreditCard: DecimalValue,
  paymentMethod: OrderPaymentMethod,
): number {
  const selectedPrice = paymentMethod === 'PIX' ? pricePix : priceCreditCard
  const fallbackPrice = paymentMethod === 'PIX' ? priceCreditCard : pricePix
  const price = selectedPrice ?? fallbackPrice

  if (price === null) {
    throw new AppError(
      400,
      'Produto sem preço disponível para essa forma de pagamento.',
    )
  }

  return price.toNumber()
}
