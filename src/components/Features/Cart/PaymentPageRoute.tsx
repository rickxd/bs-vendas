import { ArrowLeft, Copy } from 'lucide-react'
import { type FormEvent, useEffect, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { formatCurrency } from '../../../utils/currency'
import type {
  ApiMoney,
  ApiOrderStatus,
  ApiOrderResponse,
} from '../../../services/order.service'
import {
  getOrderStatus,
  processCardPayment,
} from '../../../services/order.service'
import type { PaymentMethod } from './cartTypes'
import { useCart } from './useCart'

const ORDER_STATUS_POLL_INTERVAL_MS = 15_000

interface ConfirmationState {
  paymentMethod: PaymentMethod
  total: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isApiMoney(value: unknown): value is ApiMoney {
  return (
    (typeof value === 'number' && Number.isFinite(value)) ||
    (typeof value === 'string' &&
      value.trim().length > 0 &&
      Number.isFinite(Number(value)))
  )
}

function isApiOrderResponse(value: unknown): value is ApiOrderResponse {
  if (!isRecord(value)) return false

  const isValidItem = (item: unknown) =>
    isRecord(item) &&
    typeof item.id === 'string' &&
    typeof item.productId === 'string' &&
    typeof item.productName === 'string' &&
    Number.isSafeInteger(item.quantity) &&
    Number(item.quantity) > 0 &&
    isApiMoney(item.unitPrice) &&
    (item.selectedOption === null || typeof item.selectedOption === 'string')

  const isValidPayment = (payment: unknown) =>
    isRecord(payment) &&
    typeof payment.id === 'string' &&
    (payment.method === 'PIX' || payment.method === 'CREDIT_CARD') &&
    typeof payment.status === 'string' &&
    isApiMoney(payment.amount) &&
    (payment.pixQrCodeData === null ||
      typeof payment.pixQrCodeData === 'string') &&
    (payment.pixExpiresAt === null ||
      typeof payment.pixExpiresAt === 'string')

  return (
    typeof value.id === 'string' &&
    (value.checkoutToken === undefined ||
      (typeof value.checkoutToken === 'string' &&
        /^[a-f0-9]{64}$/i.test(value.checkoutToken))) &&
    typeof value.customerName === 'string' &&
    typeof value.customerEmail === 'string' &&
    typeof value.customerPhone === 'string' &&
    (value.fulfillmentType === 'DELIVERY' ||
      value.fulfillmentType === 'PICKUP') &&
    typeof value.status === 'string' &&
    isApiMoney(value.subtotal) &&
    isApiMoney(value.shippingCost) &&
    isApiMoney(value.totalValue) &&
    (value.deliveryZipCode === null ||
      typeof value.deliveryZipCode === 'string') &&
    (value.deliveryStreet === null ||
      typeof value.deliveryStreet === 'string') &&
    (value.deliveryNumber === null ||
      typeof value.deliveryNumber === 'string') &&
    (value.deliveryComplement === null ||
      typeof value.deliveryComplement === 'string') &&
    (value.deliveryNeighborhood === null ||
      typeof value.deliveryNeighborhood === 'string') &&
    (value.deliveryCity === null || typeof value.deliveryCity === 'string') &&
    (value.deliveryState === null || typeof value.deliveryState === 'string') &&
    (value.shippingServiceId === null ||
      Number.isSafeInteger(value.shippingServiceId)) &&
    (value.shippingServiceName === null ||
      typeof value.shippingServiceName === 'string') &&
    (value.shippingCompany === null ||
      typeof value.shippingCompany === 'string') &&
    (value.shippingDeliveryTime === null ||
      Number.isSafeInteger(value.shippingDeliveryTime)) &&
    Array.isArray(value.items) &&
    value.items.length > 0 &&
    value.items.every(isValidItem) &&
    Array.isArray(value.payments) &&
    value.payments.length > 0 &&
    value.payments.every(isValidPayment)
  )
}

function isOrderRouteState(
  value: unknown,
): value is { order: ApiOrderResponse } {
  return isRecord(value) && isApiOrderResponse(value.order)
}

function formatApiMoney(value: ApiMoney) {
  return formatCurrency(typeof value === 'number' ? value : Number(value))
}

function shouldPollOrderStatus(
  paymentMethod: 'PIX' | 'CREDIT_CARD',
  orderStatus: string,
  paymentStatus: string,
  paymentAttempted: boolean,
) {
  if (orderStatus !== 'PENDING_PAYMENT') return false

  if (paymentMethod === 'PIX') {
    return paymentStatus === 'PENDING'
  }

  return (
    paymentStatus === 'PROCESSING' ||
    (paymentAttempted && paymentStatus === 'PENDING')
  )
}

function getPaymentFeedback(orderStatus: string, paymentStatus: string) {
  if (
    paymentStatus === 'APPROVED' ||
    ['PAID', 'PROCESSING', 'COMPLETED'].includes(orderStatus)
  ) {
    return {
      message: 'Pagamento aprovado!',
      className: 'payment-status-approved',
    }
  }

  if (orderStatus === 'CANCELLED' || paymentStatus === 'CANCELLED') {
    return {
      message: 'O pedido ou pagamento foi cancelado.',
      className: 'payment-status-failed',
    }
  }

  if (paymentStatus === 'DECLINED') {
    return {
      message: 'O pagamento foi recusado.',
      className: 'payment-status-failed',
    }
  }

  if (paymentStatus === 'EXPIRED') {
    return {
      message: 'O Pix expirou. Será necessário gerar um novo pedido.',
      className: 'payment-status-failed',
    }
  }

  if (paymentStatus === 'FAILED') {
    return {
      message: 'Não foi possível processar o pagamento.',
      className: 'payment-status-failed',
    }
  }

  return {
    message: 'Aguardando confirmação do pagamento.',
    className: 'payment-status-pending',
  }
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
  const { state } = useLocation()
  const [copyNotice, setCopyNotice] = useState('')
  const [latestStatus, setLatestStatus] = useState<ApiOrderStatus | null>(null)
  const [statusError, setStatusError] = useState<string | null>(null)
  const [paymentAttempted, setPaymentAttempted] = useState(false)
  const [isSubmittingCard, setIsSubmittingCard] = useState(false)
  const [cardPaymentError, setCardPaymentError] = useState<string | null>(null)
  const [cardholderName, setCardholderName] = useState('')
  const [cardNumber, setCardNumber] = useState('')
  const [expirationMonth, setExpirationMonth] = useState('')
  const [expirationYear, setExpirationYear] = useState('')
  const [securityCode, setSecurityCode] = useState('')
  const [installments, setInstallments] = useState('1')
  const routeState = isOrderRouteState(state) ? state : null
  const order = routeState?.order
  const payment = order?.payments[0]
  const orderId = order?.id
  const checkoutToken = order?.checkoutToken
  const initialOrderStatus = order?.status
  const initialPaymentStatus = payment?.status
  const paymentMethod = payment?.method

  useEffect(() => {
    if (
      !orderId ||
      !paymentMethod ||
      !initialOrderStatus ||
      !initialPaymentStatus ||
      !shouldPollOrderStatus(
        paymentMethod,
        initialOrderStatus,
        initialPaymentStatus,
        paymentAttempted,
      )
    ) {
      return
    }

    let isMounted = true
    let timeoutId: number | undefined

    const pollOrderStatus = async () => {
      try {
        const status = await getOrderStatus(orderId, checkoutToken)
        if (!isMounted) return

        if (status.id !== orderId) {
          throw new Error('A API retornou o status de outro pedido.')
        }

        setLatestStatus(status)
        setStatusError(null)
        const currentPaymentStatus = status.payments.find(
          (entry) => entry.method === paymentMethod,
        )?.status

        if (
          paymentMethod === 'CREDIT_CARD' &&
          paymentAttempted &&
          !isSubmittingCard &&
          currentPaymentStatus &&
          currentPaymentStatus !== 'PROCESSING'
        ) {
          setPaymentAttempted(false)
        }

        if (
          !currentPaymentStatus ||
          shouldPollOrderStatus(
            paymentMethod,
            status.orderStatus,
            currentPaymentStatus,
            paymentAttempted,
          )
        ) {
          timeoutId = window.setTimeout(
            pollOrderStatus,
            ORDER_STATUS_POLL_INTERVAL_MS,
          )
        }
      } catch (error) {
        if (!isMounted) return

        console.error('Falha ao consultar o status do pedido.', error)
        setStatusError(
          error instanceof Error
            ? error.message
            : 'Não foi possível consultar o status do pedido.',
        )
        timeoutId = window.setTimeout(
          pollOrderStatus,
          ORDER_STATUS_POLL_INTERVAL_MS,
        )
      }
    }

    // O primeiro refresh aguarda um intervalo; depois disso, cada consulta só
    // agenda a próxima enquanto o backend indicar que o pagamento está pendente.
    timeoutId = window.setTimeout(
      pollOrderStatus,
      ORDER_STATUS_POLL_INTERVAL_MS,
    )

    return () => {
      isMounted = false
      if (timeoutId !== undefined) window.clearTimeout(timeoutId)
    }
  }, [
    orderId,
    checkoutToken,
    paymentMethod,
    initialOrderStatus,
    initialPaymentStatus,
    paymentAttempted,
    isSubmittingCard,
  ])

  if (!order) {
    return <Navigate to="/carrinho" replace />
  }

  if (!payment) {
    return <Navigate to="/carrinho" replace />
  }

  const currentOrderStatus = latestStatus?.orderStatus ?? order.status
  const currentPaymentStatus =
    latestStatus?.payments.find((entry) => entry.method === payment.method)
      ?.status ?? payment.status
  const paymentFeedback = getPaymentFeedback(
    currentOrderStatus,
    currentPaymentStatus,
  )
  const paymentIsPending =
    currentOrderStatus === 'PENDING_PAYMENT' &&
    currentPaymentStatus === 'PENDING'
  const paymentIsApproved =
    paymentFeedback.className === 'payment-status-approved'
  const cardCanBeRetried =
    currentOrderStatus === 'PENDING_PAYMENT' &&
    ['PENDING', 'DECLINED', 'CANCELLED', 'FAILED'].includes(
      currentPaymentStatus,
    ) &&
    !paymentAttempted &&
    !isSubmittingCard
  const pixCode =
    payment.method === 'PIX' && payment.pixQrCodeData
      ? payment.pixQrCodeData
      : null

  const handleCopyPix = async () => {
    if (!pixCode) return

    try {
      if (!navigator.clipboard) {
        throw new Error('A área de transferência não está disponível.')
      }
      await navigator.clipboard.writeText(pixCode)
      setCopyNotice('Código Pix copiado.')
    } catch (error) {
      console.error('Não foi possível copiar o código Pix.', error)
      setCopyNotice(
        'Não foi possível copiar. Selecione o texto acima para copiá-lo manualmente.',
      )
    }
  }

  const handleCardPaymentSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()

    if (payment.method !== 'CREDIT_CARD' || !orderId) return

    setCardPaymentError(null)
    setStatusError(null)
    setPaymentAttempted(true)
    setIsSubmittingCard(true)

    try {
      await processCardPayment(
        orderId,
        {
          cardholderName: cardholderName.trim() || undefined,
          cardNumber,
          expirationMonth: Number(expirationMonth),
          expirationYear: Number(expirationYear),
          securityCode,
          installments: Number(installments),
        },
        checkoutToken,
      )
    } catch (error) {
      setCardPaymentError(
        error instanceof Error
          ? error.message
          : 'Não foi possível confirmar o resultado do pagamento.',
      )
    } finally {
      setCardholderName('')
      setCardNumber('')
      setExpirationMonth('')
      setExpirationYear('')
      setSecurityCode('')

      try {
        const status = await getOrderStatus(orderId, checkoutToken)

        if (status.id !== orderId) {
          setStatusError('A API retornou o status de outro pedido.')
          setPaymentAttempted(true)
        } else {
          setLatestStatus(status)
          setStatusError(null)
          const currentCardStatus = status.payments.find(
            (entry) => entry.method === 'CREDIT_CARD',
          )?.status
          setPaymentAttempted(currentCardStatus === 'PROCESSING')
          if (
            currentCardStatus &&
            !['PENDING', 'PROCESSING'].includes(currentCardStatus)
          ) {
            setCardPaymentError(null)
          }
        }
      } catch (error) {
        setStatusError(
          error instanceof Error
            ? error.message
            : 'Não foi possível consultar o status do pagamento.',
        )
        setPaymentAttempted(true)
      }

      setIsSubmittingCard(false)
    }
  }

  return (
    <main className="checkout-page">
      <div className="checkout-container payment-container">
        <Link className="checkout-back payment-back" to="/">
          <ArrowLeft size={17} /> VOLTAR À LOJA
        </Link>
        <span className="section-index">
          <i /> PEDIDO REGISTRADO
        </span>
        <h1>SEU PEDIDO.</h1>

        <div className="payment-layout">
          <section className="payment-main">
            <div className="checkout-customer-panel payment-customer">
              <span className="checkout-panel-index">
                {order.fulfillmentType === 'DELIVERY' ? 'ENTREGA' : 'RETIRADA'}
              </span>
              <h2>{order.customerName}</h2>
              <p>
                {order.customerEmail} · {order.customerPhone}
              </p>
              {order.fulfillmentType === 'DELIVERY' && (
                <p>
                  {order.deliveryStreet}, {order.deliveryNumber}
                  {order.deliveryComplement
                    ? `, ${order.deliveryComplement}`
                    : ''}
                  {' — '}
                  {order.deliveryNeighborhood}, {order.deliveryCity} -{' '}
                  {order.deliveryState} · CEP {order.deliveryZipCode}
                </p>
              )}
              {order.shippingCompany && order.shippingServiceName && (
                <p>
                  Frete: {order.shippingCompany} {order.shippingServiceName}
                  {order.shippingDeliveryTime
                    ? ` · até ${order.shippingDeliveryTime} dias úteis`
                    : ''}
                </p>
              )}
              <p>Número do pedido: {order.id}</p>
            </div>

            {payment.method === 'PIX' ? (
              <section className="checkout-customer-panel payment-method-panel">
                <span className="checkout-panel-index">PAGAMENTO VIA PIX</span>
                <h2>{paymentIsApproved ? 'PAGAMENTO APROVADO' : 'PIX DO PEDIDO'}</h2>
                <p className="checkout-panel-description">
                  O status exibido é consultado na API, que o recebe após o
                  processamento da notificação pela Rede.
                </p>
                <div
                  className={`payment-status-callout ${paymentFeedback.className}`}
                  role="status"
                  aria-live="polite"
                >
                  <strong>{paymentFeedback.message}</strong>
                  {paymentIsPending && (
                    <span>
                      A confirmação pode levar cerca de 10 minutos. Esta página
                      atualiza o status automaticamente a cada 15 segundos.
                    </span>
                  )}
                </div>
                {statusError && paymentIsPending && (
                  <p className="checkout-form-notice checkout-form-error" role="alert">
                    Não foi possível atualizar o status agora ({statusError}).
                    Uma nova tentativa será feita automaticamente.
                  </p>
                )}
                {!paymentIsApproved && paymentIsPending && pixCode ? (
                  <div className="pix-payment-content">
                    <div className="pix-qr-code">
                      <QRCodeSVG
                        value={pixCode}
                        size={180}
                        level="M"
                        includeMargin
                        title="QR Code Pix do pedido"
                      />
                    </div>
                    <div className="pix-code-area">
                      <label htmlFor="pix-order-code">PIX COPIA E COLA</label>
                      <textarea
                        id="pix-order-code"
                        value={pixCode}
                        readOnly
                        rows={4}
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
                ) : !paymentIsApproved && paymentIsPending ? (
                  <p className="checkout-form-notice" role="status">
                    A API não retornou o código Pix para este pedido. Consulte o
                    backend antes de tentar enviar o pedido novamente.
                  </p>
                ) : null}
              </section>
            ) : (
              <section className="checkout-customer-panel payment-method-panel">
                <span className="checkout-panel-index">
                  PAGAMENTO VIA CARTÃO DE CRÉDITO
                </span>
                <h2>
                  {paymentIsApproved
                    ? 'PAGAMENTO APROVADO'
                    : paymentAttempted || currentPaymentStatus === 'PROCESSING'
                      ? 'AGUARDANDO CONFIRMAÇÃO'
                      : 'PAGUE COM CARTÃO'}
                </h2>
                <p className="checkout-panel-description">
                  Os dados são enviados à Rede para processar a cobrança e não
                  são salvos no pedido.
                </p>
                {(paymentAttempted ||
                  currentPaymentStatus !== 'PENDING' ||
                  currentOrderStatus !== 'PENDING_PAYMENT') && (
                  <div
                    className={`payment-status-callout ${paymentFeedback.className}`}
                    role="status"
                    aria-live="polite"
                  >
                    <strong>{paymentFeedback.message}</strong>
                    {(paymentAttempted ||
                      currentPaymentStatus === 'PROCESSING') && (
                      <span>
                        Estamos confirmando a transação. Não tente pagar
                        novamente enquanto ela estiver em processamento.
                      </span>
                    )}
                  </div>
                )}
                {cardPaymentError && (
                  <p
                    className="checkout-form-notice checkout-form-error"
                    role="alert"
                  >
                    {cardPaymentError}
                  </p>
                )}
                {statusError && paymentAttempted && (
                  <p
                    className="checkout-form-notice checkout-form-error"
                    role="alert"
                  >
                    Não foi possível atualizar o status ({statusError}). Uma
                    nova tentativa de consulta será feita automaticamente.
                  </p>
                )}
                {cardCanBeRetried && (
                  <form
                    className="checkout-form card-payment-form"
                    onSubmit={handleCardPaymentSubmit}
                  >
                    <label className="card-payment-wide">
                      Nome no cartão (opcional)
                      <input
                        type="text"
                        autoComplete="cc-name"
                        maxLength={30}
                        value={cardholderName}
                        onChange={(event) =>
                          setCardholderName(event.currentTarget.value)
                        }
                      />
                    </label>
                    <label className="card-payment-wide">
                      Número do cartão
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="cc-number"
                        maxLength={19}
                        pattern="[0-9]{13,19}"
                        value={cardNumber}
                        onChange={(event) =>
                          setCardNumber(
                            event.currentTarget.value
                              .replace(/\D/g, '')
                              .slice(0, 19),
                          )
                        }
                        required
                      />
                    </label>
                    <label>
                      Mês de validade
                      <input
                        type="number"
                        inputMode="numeric"
                        autoComplete="cc-exp-month"
                        min={1}
                        max={12}
                        value={expirationMonth}
                        onChange={(event) =>
                          setExpirationMonth(event.currentTarget.value)
                        }
                        required
                      />
                    </label>
                    <label>
                      Ano de validade
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="cc-exp-year"
                        maxLength={4}
                        pattern="[0-9]{2}([0-9]{2})?"
                        value={expirationYear}
                        onChange={(event) =>
                          setExpirationYear(
                            event.currentTarget.value
                              .replace(/\D/g, '')
                              .slice(0, 4),
                          )
                        }
                        required
                      />
                    </label>
                    <label>
                      Código de segurança
                      <input
                        type="password"
                        inputMode="numeric"
                        autoComplete="cc-csc"
                        maxLength={4}
                        pattern="[0-9]{3,4}"
                        value={securityCode}
                        onChange={(event) =>
                          setSecurityCode(
                            event.currentTarget.value
                              .replace(/\D/g, '')
                              .slice(0, 4),
                          )
                        }
                        required
                      />
                    </label>
                    <label>
                      Parcelas
                      <select
                        value={installments}
                        onChange={(event) =>
                          setInstallments(event.currentTarget.value)
                        }
                      >
                        {Array.from({ length: 12 }, (_, index) => index + 1).map(
                          (count) => (
                            <option key={count} value={count}>
                              {count}x
                            </option>
                          ),
                        )}
                      </select>
                    </label>
                    <button
                      className="cart-primary-button card-payment-wide"
                      type="submit"
                      disabled={isSubmittingCard}
                    >
                      {isSubmittingCard ? 'PROCESSANDO...' : 'PAGAR AGORA'}
                    </button>
                  </form>
                )}
              </section>
            )}
          </section>

          <aside className="checkout-customer-panel payment-order-summary">
            <span className="checkout-panel-index">RESUMO DO PEDIDO</span>
            <ul className="payment-order-items">
              {order.items.map((item) => (
                <li key={item.id}>
                  <span>
                    {item.productName}
                    {item.selectedOption ? ` · ${item.selectedOption}` : ''} ×{' '}
                    {item.quantity}
                  </span>
                  <strong>
                    {formatApiMoney(
                      Number(item.unitPrice) * item.quantity,
                    )}
                  </strong>
                </li>
              ))}
            </ul>
            <div className="payment-total-line">
              <span>Subtotal dos produtos</span>
              <strong>{formatApiMoney(order.subtotal)}</strong>
            </div>
            <div className="payment-total-line">
              <span>Frete (calculado pela API)</span>
              <strong>{formatApiMoney(order.shippingCost)}</strong>
            </div>
            <div className="payment-total-line payment-grand-total">
              <span>TOTAL DO PEDIDO</span>
              <strong>{formatApiMoney(order.totalValue)}</strong>
            </div>
            <div className="payment-total-line">
              <span>Status do pedido</span>
              <strong>{currentOrderStatus}</strong>
            </div>
            <div className="payment-total-line">
              <span>Status do pagamento</span>
              <strong>{currentPaymentStatus}</strong>
            </div>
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
