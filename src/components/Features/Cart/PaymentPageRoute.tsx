import { ArrowLeft, Copy } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { formatCurrency } from '../../../utils/currency'
import { getCartTotal, getUnitPrice, type PaymentMethod } from './cartTypes'
import { useCart } from './useCart'

const TEST_SHIPPING_FEE = 20
const PIX_TEST_CODE = 'PIX-TESTE-NAO-PAGAR-000000000000'
const CARD_TEST_CODE = '4242'

interface ConfirmationState {
  paymentMethod: PaymentMethod
  total: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isConfirmationState(value: unknown): value is ConfirmationState {
  return (
    isRecord(value) &&
    (value.paymentMethod === 'pix' || value.paymentMethod === 'creditCard') &&
    typeof value.total === 'number' &&
    Number.isFinite(value.total) &&
    value.total >= 0
  )
}

export function PaymentPageRoute() {
  const { items, paymentMethod, guestInfo } = useCart()
  const navigate = useNavigate()
  const [copyNotice, setCopyNotice] = useState('')
  const [cardNotice, setCardNotice] = useState('')
  const subtotal = getCartTotal(items, paymentMethod)
  const total = subtotal + TEST_SHIPPING_FEE

  if (items.length === 0 || !guestInfo) {
    return <Navigate to="/carrinho" replace />
  }

  const confirmPayment = () => {
    navigate('/pedido-confirmado', {
      replace: true,
      state: { paymentMethod, total } satisfies ConfirmationState,
    })
  }

  const handleCopyPix = async () => {
    try {
      if (!navigator.clipboard) {
        throw new Error('A área de transferência não está disponível.')
      }
      await navigator.clipboard.writeText(PIX_TEST_CODE)
      setCopyNotice('Código demonstrativo copiado.')
    } catch (error) {
      console.error(
        'Não foi possível copiar o código Pix demonstrativo.',
        error,
      )
      setCopyNotice(
        'Não foi possível copiar. Selecione o texto demonstrativo acima para copiá-lo manualmente.',
      )
    }
  }

  const handleCardSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    if (formData.get('test-card-code') !== CARD_TEST_CODE) {
      setCardNotice('Código inválido. Use 4242 para concluir a simulação.')
      return
    }
    confirmPayment()
  }

  return (
    <main className="checkout-page">
      <div className="checkout-container payment-container">
        <Link className="checkout-back payment-back" to="/carrinho">
          <ArrowLeft size={17} /> VOLTAR AO CARRINHO
        </Link>
        <span className="section-index">
          <i /> FINALIZAÇÃO DO PEDIDO
        </span>
        <h1>PAGAMENTO.</h1>

        <div className="payment-layout">
          <section className="payment-main">
            <div className="checkout-customer-panel payment-customer">
              <span className="checkout-panel-index">ENTREGA</span>
              <h2>{guestInfo.name}</h2>
              <p>
                {guestInfo.email} · {guestInfo.phone}
              </p>
              <p>
                {guestInfo.street}, {guestInfo.addressNumber}
                {guestInfo.complement ? `, ${guestInfo.complement}` : ''} — CEP{' '}
                {guestInfo.postalCode}
              </p>
            </div>

            {paymentMethod === 'pix' ? (
              <section className="checkout-customer-panel payment-method-panel">
                <span className="checkout-panel-index">PAGAMENTO VIA PIX</span>
                <h2>PIX DEMONSTRATIVO</h2>
                <p className="checkout-panel-description">
                  Este QR visual e código são apenas placeholders. Não faça
                  pagamentos reais.
                </p>
                <div className="pix-payment-content">
                  <div
                    className="pix-placeholder"
                    aria-label="QR Code fictício"
                  >
                    <span>QR</span>
                    <small>DEMO</small>
                  </div>
                  <div className="pix-code-area">
                    <label htmlFor="pix-test-code">
                      PIX COPIA E COLA (FICTÍCIO)
                    </label>
                    <textarea
                      id="pix-test-code"
                      value={PIX_TEST_CODE}
                      readOnly
                      rows={3}
                      onFocus={(event) => event.currentTarget.select()}
                    />
                    <button
                      type="button"
                      className="cart-secondary-button"
                      onClick={handleCopyPix}
                    >
                      <Copy size={15} /> COPIAR CÓDIGO
                    </button>
                    {copyNotice && (
                      <p className="payment-feedback" role="status">
                        {copyNotice}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  className="cart-primary-button payment-confirm-button"
                  onClick={confirmPayment}
                >
                  CONFIRMAR PAGAMENTO (SIMULAÇÃO)
                </button>
              </section>
            ) : (
              <section className="checkout-customer-panel payment-method-panel">
                <span className="checkout-panel-index">
                  PAGAMENTO VIA CARTÃO DE CRÉDITO
                </span>
                <h2>CARTÃO DE TESTE</h2>
                <p className="checkout-panel-description">
                  Não informe dados reais de cartão. Este formulário não se
                  conecta a um gateway e aceita somente o código fictício 4242.
                </p>
                <form
                  className="checkout-form card-test-form"
                  onSubmit={handleCardSubmit}
                >
                  <label>
                    Código do cartão de teste
                    <input
                      type="text"
                      name="test-card-code"
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={4}
                      pattern="[0-9]{4}"
                      placeholder="4242"
                      required
                    />
                  </label>
                  <button type="submit" className="cart-primary-button">
                    CONFIRMAR PEDIDO (SIMULAÇÃO)
                  </button>
                  {cardNotice && (
                    <p className="checkout-form-notice" role="alert">
                      {cardNotice}
                    </p>
                  )}
                </form>
              </section>
            )}
          </section>

          <aside className="checkout-customer-panel payment-order-summary">
            <span className="checkout-panel-index">RESUMO DO PEDIDO</span>
            <ul className="payment-order-items">
              {items.map((item) => {
                const unitPrice = getUnitPrice(item, paymentMethod)
                return (
                  <li key={`${item.product.id}-${item.selectedOption}`}>
                    <span>
                      {item.product.title} · {item.selectedOption} ×{' '}
                      {item.quantity}
                    </span>
                    <strong>{formatCurrency(unitPrice * item.quantity)}</strong>
                  </li>
                )
              })}
            </ul>
            <div className="payment-total-line">
              <span>Subtotal dos produtos</span>
              <strong>{formatCurrency(subtotal)}</strong>
            </div>
            <div className="payment-total-line">
              <span>Frete (simulação)</span>
              <strong>{formatCurrency(TEST_SHIPPING_FEE)}</strong>
            </div>
            <div className="payment-total-line payment-grand-total">
              <span>TOTAL</span>
              <strong>{formatCurrency(total)}</strong>
            </div>
            <p className="checkout-demo-note">
              Frete fixo de teste. O cálculo por CEP será conectado futuramente.
            </p>
          </aside>
        </div>
      </div>
    </main>
  )
}

export function OrderConfirmationRoute() {
  const { state } = useLocation()
  const { completeCheckout } = useCart()
  const confirmation = isConfirmationState(state) ? state : null

  useEffect(() => {
    if (confirmation) completeCheckout()
  }, [confirmation, completeCheckout])

  if (!confirmation) {
    return <Navigate to="/carrinho" replace />
  }

  const paymentLabel =
    confirmation.paymentMethod === 'pix'
      ? 'Pix demonstrativo'
      : 'Cartão de teste'

  return (
    <main className="checkout-page">
      <div className="checkout-container order-confirmation">
        <span className="section-index">
          <i /> CHECKOUT DE DEMONSTRAÇÃO
        </span>
        <h1>PEDIDO SIMULADO.</h1>
        <section className="checkout-customer-panel">
          <h2>Etapa concluída</h2>
          <p>
            A confirmação abaixo é apenas uma simulação. Nenhum pagamento ou
            pedido real foi criado.
          </p>
          <div className="payment-total-line">
            <span>Forma de pagamento</span>
            <strong>{paymentLabel}</strong>
          </div>
          <div className="payment-total-line payment-grand-total">
            <span>Total simulado</span>
            <strong>{formatCurrency(confirmation.total)}</strong>
          </div>
          <Link className="cart-primary-button" to="/">
            VOLTAR À LOJA
          </Link>
        </section>
      </div>
    </main>
  )
}
