import { createContext } from 'react'
import type { ProductModalProduct } from '../Catalog/ProductModal'
import type { CartItem, PaymentMethod } from './cartTypes'

interface CartState {
  items: CartItem[]
  paymentMethod: PaymentMethod
}

export interface CartContextValue extends CartState {
  cartCount: number
  storageError: string | null
  addItem: (product: ProductModalProduct, size: string) => void
  changeQuantity: (productId: string, size: string, change: number) => void
  removeItem: (productId: string, size: string) => void
  updatePaymentMethod: (paymentMethod: PaymentMethod) => void
}

export const CartContext = createContext<CartContextValue | null>(null)
