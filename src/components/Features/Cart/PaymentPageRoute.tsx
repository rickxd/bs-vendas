import { ArrowLeft, Copy } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { formatCurrency } from '../../../utils/currency'
import type {
  ApiMoney,
  ApiOrderStatus,
  ApiOrderResponse,
} from '../../../services/order.service'
import { getOrderStatus } from '../../../services/order.service'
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

function shouldPollOrderStatus(orderStatus: string, paymentStatus: string) {
  return orderStatus === 'PENDING_PAYMENT' && paymentStatus === 'PENDING'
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
  const routeState = isOrderRouteState(state) ? state : null
  const order = routeState?.order
  const payment = order?.payments[0]
  const orderId = order?.id
  const initialOrderStatus = order?.status
  const initialPaymentStatus = payment?.status
  const paymentMethod = payment?.method

  useEffect(() => {
    if (
      !orderId ||
      paymentMethod !== 'PIX' ||
      !initialOrderStatus ||
      !initialPaymentStatus ||
      !shouldPollOrderStatus(initialOrderStatus, initialPaymentStatus)
    ) {
      return
    }

    let isMounted = true
    let timeoutId: number | undefined

    const pollOrderStatus = async () => {
      try {
        const status = await getOrderStatus(orderId)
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
          !currentPaymentStatus ||
          shouldPollOrderStatus(status.orderStatus, currentPaymentStatus)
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
    // agenda a próxima enquanto o worker ainda não concluiu o pagamento.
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
    paymentMethod,
    initialOrderStatus,
    initialPaymentStatus,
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
  const paymentIsPending = shouldPollOrderStatus(
    currentOrderStatus,
    currentPaymentStatus,
  )
  const paymentIsApproved =
    paymentFeedback.className === 'payment-status-approved'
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
                <h2>PAGAMENTO PENDENTE</h2>
                <p className="checkout-panel-description">
                  O pedido foi registrado. A cobrança por cartão ainda não está
                  integrada no fluxo do frontend; não informe dados de cartão
                  nesta etapa.
                </p>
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
