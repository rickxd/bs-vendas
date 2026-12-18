import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  PackageCheck,
  Search,
  ShoppingBag,
} from 'lucide-react'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  getAdminOrderSummary,
  listAdminOrders,
  type AdminFulfillmentType,
  type AdminOrderList,
  type AdminOrderStatus,
  type AdminOrderSummary,
  type AdminPaymentMethod,
  type AdminPaymentStatus,
} from '../services/admin-order.service'

const PAGE_SIZE = 25

const statusLabels: Record<AdminOrderStatus, string> = {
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

const paymentStatusOptions: Array<AdminPaymentStatus | 'ALL'> = [
  'ALL',
  'PENDING',
  'PROCESSING',
  'APPROVED',
  'DECLINED',
  'CANCELLED',
  'EXPIRED',
  'FAILED',
]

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
    : 'Não foi possível carregar os pedidos.'
}

export function AdminOrdersPage() {
  const [summary, setSummary] = useState<AdminOrderSummary | null>(null)
  const [orders, setOrders] = useState<AdminOrderList | null>(null)
  const [status, setStatus] = useState<AdminOrderStatus | 'ALL'>('ALL')
  const [fulfillmentType, setFulfillmentType] = useState<
    AdminFulfillmentType | 'ALL'
  >('ALL')
  const [paymentStatus, setPaymentStatus] = useState<
    AdminPaymentStatus | 'ALL'
  >('ALL')
  const [paymentMethod, setPaymentMethod] = useState<
    AdminPaymentMethod | 'ALL'
  >('ALL')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshToken, setRefreshToken] = useState(0)

  useEffect(() => {
    let active = true

    Promise.all([
      getAdminOrderSummary(),
      listAdminOrders({
        page,
        pageSize: PAGE_SIZE,
        status,
        fulfillmentType,
        paymentStatus,
        paymentMethod,
        dateFrom,
        dateTo,
        search,
      }),
    ])
      .then(([nextSummary, nextOrders]) => {
        if (!active) return
        setSummary(nextSummary)
        setOrders(nextOrders)
        setError(null)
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
  }, [
    page,
    status,
    fulfillmentType,
    paymentStatus,
    paymentMethod,
    dateFrom,
    dateTo,
    search,
    refreshToken,
  ])

  function applySearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextSearch = searchInput.trim()
    setPage(1)
    if (nextSearch === search && page === 1) {
      setLoading(true)
      setRefreshToken((current) => current + 1)
      return
    }
    setLoading(true)
    setSearch(nextSearch)
  }

  function updateStatus(value: AdminOrderStatus | 'ALL') {
    setLoading(true)
    setPage(1)
    setStatus(value)
  }

  function updateFulfillment(value: AdminFulfillmentType | 'ALL') {
    setLoading(true)
    setPage(1)
    setFulfillmentType(value)
  }

  function updatePaymentStatus(value: AdminPaymentStatus | 'ALL') {
    setLoading(true)
    setPage(1)
    setPaymentStatus(value)
  }

  function updatePaymentMethod(value: AdminPaymentMethod | 'ALL') {
    setLoading(true)
    setPage(1)
    setPaymentMethod(value)
  }

  function updateDateRange(nextDateFrom: string, nextDateTo: string) {
    setLoading(true)
    setPage(1)
    setDateFrom(nextDateFrom)
    setDateTo(nextDateTo)
  }

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">Operação</p>
          <h1>Pedidos</h1>
          <p>Acompanhe pagamentos e o andamento dos pedidos.</p>
        </div>
        <button
          className="admin-button admin-button-secondary"
          disabled={loading}
          onClick={() => {
            setLoading(true)
            setError(null)
            setRefreshToken((current) => current + 1)
          }}
          type="button"
        >
          Atualizar
        </button>
      </div>

      {error && (
        <p className="admin-alert" role="alert">
          {error}
        </p>
      )}

      <div className="admin-metric-grid admin-order-metric-grid">
        <OrderMetric
          icon={<Clock3 size={20} />}
          label="Aguardando pagamento"
          value={summary?.orders.PENDING_PAYMENT}
        />
        <OrderMetric
          icon={<ShoppingBag size={20} />}
          label="Pagos"
          value={summary?.orders.PAID}
        />
        <OrderMetric
          icon={<PackageCheck size={20} />}
          label="Em processamento"
          value={summary?.orders.PROCESSING}
        />
        <OrderMetric
          icon={<CheckCircle2 size={20} />}
          label="Concluídos"
          value={summary?.orders.COMPLETED}
        />
        <OrderMetric
          icon={<ShoppingBag size={20} />}
          label="Cancelados"
          value={summary?.orders.CANCELLED}
        />
      </div>

      <section className="admin-panel">
        <div className="admin-panel-heading admin-order-panel-heading">
          <div>
            <h2>Todos os pedidos</h2>
            <p>
              {orders
                ? `${orders.pagination.total} pedido(s)`
                : 'Carregando pedidos...'}
            </p>
          </div>
          <div className="admin-order-filters">
            <form className="admin-order-search" onSubmit={applySearch}>
              <Search size={16} aria-hidden="true" />
              <input
                aria-label="Buscar pedido ou cliente"
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="UUID completo, cliente, e-mail ou telefone"
                value={searchInput}
              />
              <button
                className="admin-button admin-button-secondary"
                type="submit"
              >
                Buscar
              </button>
            </form>
            <label className="admin-filter">
              <span>Status</span>
              <select
                onChange={(event) =>
                  updateStatus(event.target.value as AdminOrderStatus | 'ALL')
                }
                value={status}
              >
                <option value="ALL">Todos</option>
                {Object.entries(statusLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="admin-filter">
              <span>Entrega</span>
              <select
                onChange={(event) =>
                  updateFulfillment(
                    event.target.value as AdminFulfillmentType | 'ALL',
                  )
                }
                value={fulfillmentType}
              >
                <option value="ALL">Todas</option>
                <option value="DELIVERY">Entrega</option>
                <option value="PICKUP">Retirada</option>
              </select>
            </label>
            <label className="admin-filter">
              <span>Pagamento</span>
              <select
                onChange={(event) =>
                  updatePaymentStatus(
                    event.target.value as AdminPaymentStatus | 'ALL',
                  )
                }
                value={paymentStatus}
              >
                <option value="ALL">Todos</option>
                {paymentStatusOptions
                  .filter((value) => value !== 'ALL')
                  .map((value) => (
                    <option key={value} value={value}>
                      {paymentStatusLabels[value]}
                    </option>
                  ))}
              </select>
            </label>
            <label className="admin-filter">
              <span>Método</span>
              <select
                onChange={(event) =>
                  updatePaymentMethod(
                    event.target.value as AdminPaymentMethod | 'ALL',
                  )
                }
                value={paymentMethod}
              >
                <option value="ALL">Todos</option>
                <option value="PIX">Pix</option>
                <option value="CREDIT_CARD">Cartão</option>
              </select>
            </label>
            <label className="admin-filter admin-date-filter">
              <span>De</span>
              <input
                max={dateTo || undefined}
                onChange={(event) =>
                  updateDateRange(event.target.value, dateTo)
                }
                type="date"
                value={dateFrom}
              />
            </label>
            <label className="admin-filter admin-date-filter">
              <span>Até</span>
              <input
                min={dateFrom || undefined}
                onChange={(event) =>
                  updateDateRange(dateFrom, event.target.value)
                }
                type="date"
                value={dateTo}
              />
            </label>
          </div>
        </div>

        <div className="admin-table-scroll">
          <table className="admin-table admin-orders-table">
            <thead>
              <tr>
                <th>Pedido</th>
                <th>Cliente</th>
                <th>Pagamento</th>
                <th>Entrega</th>
                <th>Total</th>
                <th>Status</th>
                <th>Recebido em</th>
                <th aria-label="Ações" />
              </tr>
            </thead>
            <tbody>
              {orders?.items.map((order) => {
                const latestPayment = order.payments[0]
                return (
                  <tr key={order.id}>
                    <td>
                      <strong>#{order.id.slice(0, 8).toUpperCase()}</strong>
                      <small className="admin-table-subtext">
                        <span title={order.id}>{order.id}</span>
                      </small>
                      <small className="admin-table-subtext">
                        {order.items.reduce(
                          (total, item) => total + item.quantity,
                          0,
                        )}{' '}
                        item(ns)
                      </small>
                    </td>
                    <td>
                      <strong>{order.customerName}</strong>
                      <small className="admin-table-subtext">
                        {order.customerEmail}
                      </small>
                    </td>
                    <td>
                      {latestPayment ? (
                        <>
                          <span>
                            {latestPayment.method === 'PIX'
                              ? 'Pix'
                              : 'Cartão'}
                          </span>
                          <small className="admin-table-subtext">
                            {paymentStatusLabels[latestPayment.status]}
                          </small>
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      {order.fulfillmentType === 'DELIVERY'
                        ? 'Entrega'
                        : 'Retirada'}
                    </td>
                    <td>{formatCurrency(order.totalValue)}</td>
                    <td>
                      <span
                        className={`admin-status-badge is-order-${order.status.toLowerCase()}`}
                      >
                        {statusLabels[order.status]}
                      </span>
                    </td>
                    <td>{formatDate(order.createdAt)}</td>
                    <td className="admin-table-action">
                      <Link
                        aria-label={`Ver pedido ${order.id.slice(0, 8)}`}
                        className="admin-icon-button"
                        to={`/admin/pedidos/${encodeURIComponent(order.id)}`}
                      >
                        <ArrowRight size={18} aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                )
              })}
              {!loading && orders?.items.length === 0 && (
                <tr>
                  <td className="admin-empty-cell" colSpan={8}>
                    Nenhum pedido encontrado com esses filtros.
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td className="admin-empty-cell" colSpan={8}>
                    Carregando pedidos...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {orders && orders.pagination.totalPages > 1 && (
          <div className="admin-pagination">
            <span>
              Página {orders.pagination.page} de{' '}
              {orders.pagination.totalPages}
            </span>
            <div>
              <button
                className="admin-button admin-button-secondary"
                disabled={loading || page <= 1}
                onClick={() => {
                  setLoading(true)
                  setPage((current) => current - 1)
                }}
                type="button"
              >
                Anterior
              </button>
              <button
                className="admin-button admin-button-secondary"
                disabled={loading || page >= orders.pagination.totalPages}
                onClick={() => {
                  setLoading(true)
                  setPage((current) => current + 1)
                }}
                type="button"
              >
                Próxima
              </button>
            </div>
          </div>
        )}
      </section>
    </section>
  )
}

function OrderMetric({
  icon,
  label,
  value,
}: {
  icon: ReactNode
  label: string
  value: number | undefined
}) {
  return (
    <article className="admin-metric-card">
      <span className="admin-metric-icon" aria-hidden="true">
        {icon}
      </span>
      <span className="admin-metric-label">{label}</span>
      <strong className="admin-metric-value">
        {value === undefined ? '—' : value}
      </strong>
    </article>
  )
}
