import type { ProductModalProduct } from '../Catalog/ProductModal'

export type PaymentMethod = 'pix' | 'creditCard'

export interface CartItem {
  product: ProductModalProduct
  selectedOption: string | null
  quantity: number
}

export function getEffectivePrice(
  prices: ProductModalProduct['prices'],
  paymentMethod: PaymentMethod,
): number {
  const selectedPrice = prices[paymentMethod]
  const fallbackPrice = paymentMethod === 'pix' ? prices.creditCard : prices.pix

  const price = selectedPrice ?? fallbackPrice

  if (price === null) {
    throw new Error('O produto não possui nenhum preço cadastrado.')
  }

  return price
}

export function getUnitPrice(
  item: CartItem,
  paymentMethod: PaymentMethod,
): number {
  return getEffectivePrice(item.product.prices, paymentMethod)
}

export function getCartTotal(
  items: CartItem[],
  paymentMethod: PaymentMethod,
): number {
  return items.reduce(
    (total, item) => total + getUnitPrice(item, paymentMethod) * item.quantity,
    0,
  )
}
