import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  createOrder,
  getShippingQuotes,
} from '../../../services/order.service'
import { CheckoutPage } from './CheckoutPage'
import { useCart } from './useCart'

export function CartPageRoute() {
  const {
    items,
    paymentMethod,
    changeQuantity,
    removeItem,
    updatePaymentMethod,
    guestInfo,
    saveGuestInfo,
    completeCheckout,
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
      guestInfo={guestInfo}
      onRequestShippingQuotes={async (nextGuestInfo) =>
        getShippingQuotes({
          zipCode: nextGuestInfo.postalCode,
          paymentMethod:
            paymentMethod === 'pix' ? 'PIX' : 'CREDIT_CARD',
          items: items.map(({ product, quantity, selectedOption }) => ({
            productId: product.id,
            quantity,
            selectedOption,
          })),
        })
      }
      onGuestContinue={async (nextGuestInfo, shippingQuote) => {
        const guestInfoSaved = saveGuestInfo(nextGuestInfo)

        try {
          const order = await createOrder({
            customerName: nextGuestInfo.name,
            customerEmail: nextGuestInfo.email,
            customerPhone: nextGuestInfo.phone,
            fulfillmentType: nextGuestInfo.fulfillmentType,
            paymentMethod:
              paymentMethod === 'pix' ? 'PIX' : 'CREDIT_CARD',
            // O servidor recebe apenas identificadores/opções/quantidades e
            // recalcula preço, frete e total usando os registros atuais.
            items: items.map(({ product, quantity, selectedOption }) => ({
              productId: product.id,
              quantity,
              selectedOption,
            })),
            delivery:
              nextGuestInfo.fulfillmentType === 'DELIVERY'
                ? {
                    zipCode: nextGuestInfo.postalCode,
                    street: nextGuestInfo.street,
                    number: nextGuestInfo.addressNumber,
                    complement: nextGuestInfo.complement || null,
                    neighborhood: nextGuestInfo.neighborhood,
                    city: nextGuestInfo.city,
                    state: nextGuestInfo.state,
                  }
                : null,
            shippingQuote:
              nextGuestInfo.fulfillmentType === 'DELIVERY' && shippingQuote
                ? {
                    serviceId: shippingQuote.id,
                    price: shippingQuote.price,
                  }
                : null,
          })

          // A resposta contém valores efetivos do banco e, para Pix, o
          // pixQrCodeData produzido pelo serviço de pagamento.
          completeCheckout()
          navigate('/pagamento', { replace: true, state: { order } })
          return null
        } catch (error) {
          console.error('Falha ao criar o pedido na API.', error)
          const apiError = error instanceof Error
            ? error.message
            : 'Não foi possível enviar o pedido. Tente novamente.'
          return guestInfoSaved
            ? apiError
            : `${apiError} Não foi possível salvar os dados no navegador; mantenha a página aberta para preservar o formulário.`
        }
      }}
      onBackToStore={backToStore}
    />
  )
}
