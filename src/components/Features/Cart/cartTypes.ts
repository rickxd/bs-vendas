import type { ProductModalProduct } from '../Catalog/ProductModal'

export type PaymentMethod = 'pix' | 'creditCard'

export interface CartItem {
  product: ProductModalProduct
  size: string
  quantity: number
}

export function getUnitPrice(item: CartItem, paymentMethod: PaymentMethod) {
  return item.product.prices[paymentMethod]
}

export function getCartTotal(
  items: CartItem[],
  paymentMethod: PaymentMethod,
) {
  return items.reduce(
    (total, item) =>
      total + getUnitPrice(item, paymentMethod) * item.quantity,
    0,
  )
}
