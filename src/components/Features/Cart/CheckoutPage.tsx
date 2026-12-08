import { ArrowLeft } from 'lucide-react'
import { formatCurrency } from '../../../utils/currency'
import { CartItemsTable } from './CartItemsTable'
import { getCartTotal, type CartItem, type PaymentMethod } from './cartTypes'
import { CheckoutCustomerOptions } from './CheckoutCustomerOptions'
import type { GuestCheckoutInfo } from './guestCheckoutTypes'
import type { ShippingQuote } from '../../../services/order.service'
import { PaymentMethodSelector } from './PaymentMethodSelector'

interface CheckoutPageProps {
  items: CartItem[]
  paymentMethod: PaymentMethod
  onPaymentMethodChange: (paymentMethod: PaymentMethod) => void
  onQuantityChange: (
    productId: string,
    selectedOption: string | null,
    change: number,
  ) => void
  onRemove: (productId: string, selectedOption: string | null) => void
  guestInfo: GuestCheckoutInfo | null
  onRequestShippingQuotes: (
    guestInfo: GuestCheckoutInfo,
  ) => Promise<ShippingQuote[]>
  onGuestContinue: (
    guestInfo: GuestCheckoutInfo,
    shippingQuote: ShippingQuote | null,
  ) => Promise<string | null>
  onBackToStore: () => void
}

export function CheckoutPage({
  items,
  paymentMethod,
  onPaymentMethodChange,
  onQuantityChange,
  onRemove,
  guestInfo,
  onRequestShippingQuotes,
  onGuestContinue,
  onBackToStore,
}: CheckoutPageProps) {
  const total = getCartTotal(items, paymentMethod)

  return (
    <main className="checkout-page">
      <div className="checkout-container">
        <button type="button" className="checkout-back" onClick={onBackToStore}>
          <ArrowLeft size={17} /> VOLTAR À LOJA
        </button>
        <span className="section-index">
          <i /> CARRINHO DE COMPRAS
        </span>
        <h1>SUA SACOLA.</h1>
        {items.length === 0 ? (
          <div className="checkout-empty">
            <p>Sua sacola está vazia.</p>
            <button
              type="button"
              className="cart-primary-button"
              onClick={onBackToStore}
            >
              VOLTAR À LOJA
            </button>
          </div>
        ) : (
          <>
            <CartItemsTable
              items={items}
              paymentMethod={paymentMethod}
              onQuantityChange={onQuantityChange}
              onRemove={onRemove}
            />
            <div className="checkout-summary">
              <PaymentMethodSelector
                value={paymentMethod}
                onChange={onPaymentMethodChange}
              />
              <div className="cart-total">
                <span>SUBTOTAL ESTIMADO</span>
                <strong>{formatCurrency(total)}</strong>
              </div>
            </div>
            <CheckoutCustomerOptions
              items={items}
              paymentMethod={paymentMethod}
              guestInfo={guestInfo}
              onRequestShippingQuotes={onRequestShippingQuotes}
              onGuestContinue={onGuestContinue}
            />
            <p className="checkout-notice">
              O preço dos produtos e o frete são validados pela API antes da
              confirmação do pedido.
            </p>
            <div className="checkout-actions">
              <button
                type="button"
                className="cart-primary-button"
                onClick={onBackToStore}
              >
                CONTINUAR COMPRANDO
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  )
}
