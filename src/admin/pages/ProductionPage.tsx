import { ArrowRight, Boxes, CheckCircle2, Clock3, PackageCheck } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  getProductionSummary,
  listProductionBatches,
  type BatchStatus,
  type ProductionBatchList,
  type ProductionSummary,
} from '../services/production.service'

const PAGE_SIZE = 20

function formatDate(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'Não foi possível carregar os dados de produção.'
}

export function ProductionPage() {
  const [summary, setSummary] = useState<ProductionSummary | null>(null)
  const [batchList, setBatchList] = useState<ProductionBatchList | null>(null)
  const [statusFilter, setStatusFilter] = useState<BatchStatus | 'ALL'>('OPEN')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadProduction = useCallback(async () => {
    try {
      const [nextSummary, nextBatchList] = await Promise.all([
        getProductionSummary(),
        listProductionBatches({
          page,
          pageSize: PAGE_SIZE,
          ...(statusFilter === 'ALL' ? {} : { status: statusFilter }),
        }),
      ])
      setSummary(nextSummary)
      setBatchList(nextBatchList)
    } catch (loadError) {
      setError(getErrorMessage(loadError))
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter])

  useEffect(() => {
    let active = true
    Promise.all([
      getProductionSummary(),
      listProductionBatches({
        page,
        pageSize: PAGE_SIZE,
        ...(statusFilter === 'ALL' ? {} : { status: statusFilter }),
      }),
    ])
      .then(([nextSummary, nextBatchList]) => {
        if (!active) return
        setSummary(nextSummary)
        setBatchList(nextBatchList)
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
  }, [page, statusFilter])

  function changeFilter(value: BatchStatus | 'ALL') {
    setLoading(true)
    setError(null)
    setStatusFilter(value)
    setPage(1)
  }

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">Operação</p>
          <h1>Produção</h1>
          <p>Acompanhe os lotes e o andamento das unidades.</p>
        </div>
        <button
          className="admin-button admin-button-secondary"
          disabled={loading}
          onClick={() => {
            setLoading(true)
            setError(null)
            void loadProduction()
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

      <div className="admin-metric-grid">
        <MetricCard
          icon={<Boxes size={20} />}
          label="Lotes abertos"
          value={summary?.batches.open}
        />
        <MetricCard
          icon={<Boxes size={20} />}
          label="Lotes encerrados"
          value={summary?.batches.closed}
        />
        <MetricCard
          icon={<Clock3 size={20} />}
          label="Aguardando"
          value={summary?.units.pending}
        />
        <MetricCard
          icon={<PackageCheck size={20} />}
          label="Em produção"
          value={summary?.units.inProgress}
        />
        <MetricCard
          icon={<CheckCircle2 size={20} />}
          label="Concluídas"
          value={summary?.units.completed}
        />
        <MetricCard
          icon={<Boxes size={20} />}
          label="Disponíveis"
          value={summary?.units.available}
        />
        <MetricCard
          icon={<PackageCheck size={20} />}
          label="Reservadas"
          value={summary?.units.reserved}
        />
      </div>

      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <h2>Lotes de produção</h2>
            <p>
              {batchList
                ? `${batchList.pagination.total} lote(s)`
                : 'Carregando lotes...'}
            </p>
          </div>
          <label className="admin-filter">
            <span>Exibir</span>
            <select
              onChange={(event) =>
                changeFilter(event.target.value as BatchStatus | 'ALL')
              }
              value={statusFilter}
            >
              <option value="OPEN">Abertos</option>
              <option value="CLOSED">Encerrados</option>
              <option value="ALL">Todos</option>
            </select>
          </label>
        </div>

        <div className="admin-table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Produto</th>
                <th>Opção</th>
                <th>Unidades</th>
                <th>Status</th>
                <th>Criado em</th>
                <th aria-label="Ações" />
              </tr>
            </thead>
            <tbody>
              {batchList?.items.map((batch) => (
                <tr key={batch.id}>
                  <td>
                    <strong>{batch.productName}</strong>
                  </td>
                  <td>{batch.selectedOption || '—'}</td>
                  <td>{batch._count?.units ?? '—'}</td>
                  <td>
                    <span
                      className={`admin-status-badge ${batch.status === 'OPEN' ? 'is-open' : 'is-closed'}`}
                    >
                      {batch.status === 'OPEN' ? 'Aberto' : 'Encerrado'}
                    </span>
                  </td>
                  <td>{formatDate(batch.createdAt)}</td>
                  <td className="admin-table-action">
                    <Link
                      aria-label={`Ver lote de ${batch.productName}`}
                      className="admin-icon-button"
                      to={`/admin/producao/${encodeURIComponent(batch.id)}`}
                    >
                      <ArrowRight size={18} aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              ))}
              {!loading && batchList?.items.length === 0 && (
                <tr>
                  <td className="admin-empty-cell" colSpan={6}>
                    Nenhum lote encontrado para este filtro.
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td className="admin-empty-cell" colSpan={6}>
                    Carregando lotes...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {batchList && batchList.pagination.totalPages > 1 && (
          <div className="admin-pagination">
            <span>
              Página {batchList.pagination.page} de{' '}
              {batchList.pagination.totalPages}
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
                disabled={
                  loading || page >= batchList.pagination.totalPages
                }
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

function MetricCard({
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
