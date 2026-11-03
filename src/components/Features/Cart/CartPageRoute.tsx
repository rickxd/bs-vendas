import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckoutPage } from './CheckoutPage'
import { useCart } from './useCart'

export function CartPageRoute() {
  const {
    items,
    paymentMethod,
    changeQuantity,
    removeItem,
    updatePaymentMethod,
  } = useCart()
  const navigate = useNavigate()

  const backToStore = useCallback(() => {
    navigate('/')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [navigate])

  return (
    <CheckoutPage
      items={items}
      paymentMethod={paymentMethod}
      onPaymentMethodChange={updatePaymentMethod}
      onQuantityChange={changeQuantity}
      onRemove={removeItem}
      onBackToStore={backToStore}
    />
  )
}
