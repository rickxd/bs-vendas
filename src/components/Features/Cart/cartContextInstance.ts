import { createContext } from 'react'
import type { ProductModalProduct } from '../Catalog/ProductModal'
import type { CartItem, PaymentMethod } from './cartTypes'
import type { GuestCheckoutInfo } from './guestCheckoutTypes'

interface CartState {
  items: CartItem[]
  paymentMethod: PaymentMethod
}

export interface CartContextValue extends CartState {
  guestInfo: GuestCheckoutInfo | null
  cartCount: number
  storageError: string | null
  addItem: (product: ProductModalProduct, selectedOption: string | null) => void
  changeQuantity: (
    productId: string,
    selectedOption: string | null,
    change: number,
  ) => void
  removeItem: (productId: string, selectedOption: string | null) => void
  updatePaymentMethod: (paymentMethod: PaymentMethod) => void
  saveGuestInfo: (guestInfo: GuestCheckoutInfo) => boolean
  completeCheckout: () => void
}

export const CartContext = createContext<CartContextValue | null>(null)
