import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  PackageCheck,
  RotateCw,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  getAdminOrder,
  updateAdminOrderStatus,
  type AdminOrder,
  type AdminOrderStatus,
} from '../services/admin-order.service'

const orderStatusLabels: Record<AdminOrderStatus, string> = {
  PENDING_PAYMENT: 'Aguardando pagamento',
  PAID: 'Pago',
  PROCESSING: 'Em processamento',
  COMPLETED: 'Concluído',
  CANCELLED: 'Cancelado',
}

const paymentStatusLabels = {
  PENDING: 'Pendente',
  PROCESSING: 'Em processamento',
  APPROVED: 'Aprovado',
  DECLINED: 'Recusado',
  CANCELLED: 'Cancelado',
  EXPIRED: 'Expirado',
  FAILED: 'Falhou',
}

const productionStatusLabels = {
  PENDING: 'Aguardando',
  IN_PROGRESS: 'Em produção',
  COMPLETED: 'Concluída',
}

function formatCurrency(value: string) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number(value))
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'Não foi possível carregar o pedido.'
}

export function AdminOrderPage() {
  const { orderId = '' } = useParams()
  const [order, setOrder] = useState<AdminOrder | null>(null)
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    getAdminOrder(orderId)
      .then((result) => {
        if (active) {
          setOrder(result)
          setError(null)
        }
      })
      .catch((loadError: unknown) => {
        if (active) setError(getErrorMessage(loadError))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [orderId])

  async function refreshOrder() {
    setLoading(true)
    setError(null)
    try {
      setOrder(await getAdminOrder(orderId))
    } catch (loadError) {
      setError(getErrorMessage(loadError))
    } finally {
      setLoading(false)
    }
  }

  async function advanceStatus(
    status: Extract<AdminOrderStatus, 'PROCESSING' | 'COMPLETED'>,
  ) {
    if (!order) return
    setUpdating(true)
    setError(null)
    try {
      const updatedOrder = await updateAdminOrderStatus(
        order.id,
        status,
        reason.trim() || undefined,
      )
      setOrder(updatedOrder)
      setReason('')
    } catch (updateError) {
      setError(getErrorMessage(updateError))
    } finally {
      setUpdating(false)
    }
  }

  const totalUnits = order?.items.reduce(
    (total, item) => total + item.quantity,
    0,
  )
  const productionUnits = order?.items.flatMap((item) => item.productionUnits)
  const completedUnits =
    productionUnits?.filter((unit) => unit.status === 'COMPLETED').length ?? 0

  return (
    <section className="admin-page">
      <Link className="admin-back-link" to="/admin/pedidos">
        <ArrowLeft size={17} aria-hidden="true" />
        Voltar para pedidos
      </Link>

      {error && (
        <p className="admin-alert" role="alert">
          {error}
        </p>
      )}

      {loading && order?.id !== orderId ? (
        <p className="admin-loading">Carregando pedido...</p>
      ) : order?.id === orderId ? (
        <>
          <div className="admin-page-heading admin-order-detail-heading">
            <div>
              <p className="admin-eyebrow">Pedido administrativo</p>
              <h1>#{order.id.slice(0, 8).toUpperCase()}</h1>
              <p className="admin-order-id">{order.id}</p>
              <p>Recebido em {formatDate(order.createdAt)}</p>
            </div>
            <div className="admin-order-detail-actions">
              <span
                className={`admin-status-badge is-order-${order.status.toLowerCase()}`}
              >
                {orderStatusLabels[order.status]}
              </span>
              <button
                aria-label="Atualizar pedido"
                className="admin-icon-button"
                disabled={loading}
                onClick={() => void refreshOrder()}
                title="Atualizar"
                type="button"
              >
                <RotateCw size={17} aria-hidden="true" />
              </button>
            </div>
          </div>

          {order.status === 'PAID' && (
            <section className="admin-panel admin-order-status-panel">
              <div>
                <h2>Iniciar processamento</h2>
                <p>
                  Confirma que o pedido pago está sendo preparado para entrega
                  ou retirada.
                </p>
              </div>
              <label>
                Motivo ou observação (opcional)
                <input
                  maxLength={500}
                  onChange={(event) => setReason(event.target.value)}
                  value={reason}
                />
              </label>
              <button
                className="admin-button admin-button-primary"
                disabled={updating}
                onClick={() => void advanceStatus('PROCESSING')}
                type="button"
              >
                <PackageCheck size={17} aria-hidden="true" />
                {updating ? 'Atualizando...' : 'Iniciar processamento'}
              </button>
            </section>
          )}

          {order.status === 'PROCESSING' && (
            <section className="admin-panel admin-order-status-panel">
              <div>
                <h2>Concluir pedido</h2>
                <p>
                  Use quando o pedido tiver sido entregue ou retirado pelo
                  cliente.
                </p>
              </div>
              <label>
                Motivo ou observação (opcional)
                <input
                  maxLength={500}
                  onChange={(event) => setReason(event.target.value)}
                  value={reason}
                />
              </label>
              <button
                className="admin-button admin-button-primary"
                disabled={updating}
                onClick={() => void advanceStatus('COMPLETED')}
                type="button"
              >
                <CheckCircle2 size={17} aria-hidden="true" />
                {updating ? 'Atualizando...' : 'Concluir pedido'}
              </button>
            </section>
          )}

          <div className="admin-order-detail-grid">
            <section className="admin-panel admin-order-detail-panel">
              <div className="admin-panel-heading">
                <div>
                  <h2>Itens do pedido</h2>
                  <p>{totalUnits} unidade(s)</p>
                </div>
              </div>
              <div className="admin-order-item-list">
                {order.items.map((item) => (
                  <article className="admin-order-item" key={item.id}>
                    <div className="admin-order-item-heading">
                      <div>
                        <strong>{item.productName}</strong>
                        <small>
                          {item.selectedOption || 'Sem opção'} · Quantidade:{' '}
                          {item.quantity}
                        </small>
                      </div>
                      <strong>
                        {formatCurrency(
                          (Number(item.unitPrice) * item.quantity).toFixed(2),
                        )}
                      </strong>
                    </div>
                    {item.productionUnits.length > 0 && (
                      <div className="admin-order-production">
                        Produção:{' '}
                        {item.productionUnits.map((unit) => (
                          <span
                            className={`admin-unit-status is-${unit.status.toLowerCase()}`}
                            key={unit.id}
                          >
                            {productionStatusLabels[unit.status]}
                          </span>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
                {order.productionEntry === null && (
                  <p className="admin-order-notice">
                    Este pedido ainda não possui uma entrada de produção.
                  </p>
                )}
              </div>
            </section>

            <section className="admin-panel admin-order-detail-panel">
              <div className="admin-panel-heading">
                <div>
                  <h2>Cliente e entrega</h2>
                  <p>Dados registrados no checkout</p>
                </div>
              </div>
              <div className="admin-order-information">
                <p>
                  <strong>{order.customerName}</strong>
                  <span>{order.customerEmail}</span>
                  <span>{order.customerPhone}</span>
                </p>
                {order.fulfillmentType === 'DELIVERY' ? (
                  <p>
                    <strong>Endereço de entrega</strong>
                    <span>
                      {order.deliveryStreet}, {order.deliveryNumber}
                      {order.deliveryComplement
                        ? ` - ${order.deliveryComplement}`
                        : ''}
                    </span>
                    <span>
                      {order.deliveryNeighborhood}, {order.deliveryCity} -{' '}
                      {order.deliveryState}
                    </span>
                    <span>CEP {order.deliveryZipCode}</span>
                    {order.shippingServiceName && (
                      <span>
                        Frete: {order.shippingServiceName}
                        {order.shippingCompany
                          ? ` (${order.shippingCompany})`
                          : ''}
                      </span>
                    )}
                  </p>
                ) : (
                  <p>
                    <strong>Retirada</strong>
                    <span>Pedido para retirada pelo cliente.</span>
                  </p>
                )}
              </div>
            </section>

            <section className="admin-panel admin-order-detail-panel">
              <div className="admin-panel-heading">
                <div>
                  <h2>Resumo financeiro</h2>
                  <p>Valores registrados no pedido</p>
                </div>
              </div>
              <div className="admin-order-information">
                <div className="admin-order-total-row">
                  <span>Subtotal</span>
                  <span>{formatCurrency(order.subtotal)}</span>
                </div>
                <div className="admin-order-total-row">
                  <span>Frete</span>
                  <span>{formatCurrency(order.shippingCost)}</span>
                </div>
                <div className="admin-order-total-row is-total">
                  <strong>Total</strong>
                  <strong>{formatCurrency(order.totalValue)}</strong>
                </div>
                <div className="admin-order-payments">
                  <strong>Pagamentos</strong>
                  {order.payments.map((payment, index) => (
                    <p key={`${payment.method}-${payment.createdAt}-${index}`}>
                      <span>
                        {payment.method === 'PIX' ? 'Pix' : 'Cartão'} ·{' '}
                        {paymentStatusLabels[payment.status]}
                      </span>
                      <strong>{formatCurrency(payment.amount)}</strong>
                    </p>
                  ))}
                </div>
              </div>
            </section>

            <section className="admin-panel admin-order-detail-panel">
              <div className="admin-panel-heading">
                <div>
                  <h2>Histórico do pedido</h2>
                  <p>Alterações administrativas de status</p>
                </div>
              </div>
              <div className="admin-order-history">
                {order.adminHistory.length > 0 ? (
                  order.adminHistory.map((entry) => (
                    <article key={entry.id}>
                      <Clock3 size={16} aria-hidden="true" />
                      <div>
                        <strong>
                          {orderStatusLabels[entry.previousStatus]} →{' '}
                          {orderStatusLabels[entry.newStatus]}
                        </strong>
                        <span>
                          {entry.admin.name} · {formatDate(entry.createdAt)}
                        </span>
                        {entry.reason && <p>{entry.reason}</p>}
                      </div>
                    </article>
                  ))
                ) : (
                  <p>Nenhuma alteração administrativa registrada.</p>
                )}
              </div>
            </section>
          </div>
          {productionUnits && productionUnits.length > 0 && (
            <p className="admin-order-production-summary">
              Produção concluída: {completedUnits} de {productionUnits.length}{' '}
              unidade(s)
            </p>
          )}
        </>
      ) : (
        <p className="admin-empty-message">Pedido não encontrado.</p>
      )}
    </section>
  )
}
