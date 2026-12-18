import { ArrowLeft, Check, History, LockKeyhole, RotateCw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  closeProductionBatch,
  getProductionBatch,
  getProductionUnitHistory,
  updateProductionUnitAllocation,
  updateProductionUnitStatus,
  type ProductionBatchDetail,
  type ProductionStatus,
  type ProductionUnit,
  type ProductionUnitHistoryItem,
} from '../services/production.service'

const PAGE_SIZE = 50

const statusLabels: Record<ProductionStatus, string> = {
  PENDING: 'Aguardando',
  IN_PROGRESS: 'Em produção',
  COMPLETED: 'Concluída',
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
    : 'Não foi possível concluir a operação.'
}

export function ProductionBatchPage() {
  const { batchId = '' } = useParams()
  const [batch, setBatch] = useState<ProductionBatchDetail | null>(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [closingBatch, setClosingBatch] = useState(false)
  const [busyUnitId, setBusyUnitId] = useState<string | null>(null)
  const [editingAllocationId, setEditingAllocationId] = useState<string | null>(
    null,
  )
  const [allocationInputs, setAllocationInputs] = useState<
    Record<string, string>
  >({})
  const [historyUnitId, setHistoryUnitId] = useState<string | null>(null)
  const [history, setHistory] = useState<ProductionUnitHistoryItem[]>([])
  const [error, setError] = useState<string | null>(null)

  const loadBatch = useCallback(async () => {
    if (!batchId) return
    try {
      setBatch(await getProductionBatch(batchId, page, PAGE_SIZE))
    } catch (loadError) {
      setError(getErrorMessage(loadError))
    } finally {
      setLoading(false)
    }
  }, [batchId, page])

  useEffect(() => {
    let active = true
    if (batchId) {
      getProductionBatch(batchId, page, PAGE_SIZE)
        .then((nextBatch) => {
          if (active) setBatch(nextBatch)
        })
        .catch((loadError: unknown) => {
          if (active) setError(getErrorMessage(loadError))
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }
    return () => {
      active = false
    }
  }, [batchId, page])

  async function changeStatus(unit: ProductionUnit, status: ProductionStatus) {
    setBusyUnitId(unit.id)
    setError(null)
    try {
      await updateProductionUnitStatus(unit.id, status)
      setLoading(true)
      await loadBatch()
    } catch (updateError) {
      setError(getErrorMessage(updateError))
    } finally {
      setBusyUnitId(null)
    }
  }

  async function changeAllocation(unit: ProductionUnit) {
    const rawOrderItemId = allocationInputs[unit.id]?.trim() ?? ''
    const orderItemId = rawOrderItemId || null

    if (
      orderItemId === null &&
      !window.confirm('Deseja liberar esta unidade para ficar disponível?')
    ) {
      return
    }

    setBusyUnitId(unit.id)
    setError(null)
    try {
      await updateProductionUnitAllocation(unit.id, orderItemId)
      setEditingAllocationId(null)
      setAllocationInputs((current) => ({ ...current, [unit.id]: '' }))
      setLoading(true)
      await loadBatch()
    } catch (allocationError) {
      setError(getErrorMessage(allocationError))
    } finally {
      setBusyUnitId(null)
    }
  }

  async function toggleHistory(unitId: string) {
    setError(null)
    if (historyUnitId === unitId) {
      setHistoryUnitId(null)
      return
    }
    try {
      const response = await getProductionUnitHistory(unitId)
      setHistory(response.items)
      setHistoryUnitId(unitId)
    } catch (historyError) {
      setError(getErrorMessage(historyError))
    }
  }

  async function handleCloseBatch() {
    if (!batch || !window.confirm('Deseja encerrar este lote de produção?')) {
      return
    }
    setError(null)
    setClosingBatch(true)
    try {
      await closeProductionBatch(batch.id)
      setLoading(true)
      await loadBatch()
    } catch (closeError) {
      setError(getErrorMessage(closeError))
    } finally {
      setClosingBatch(false)
    }
  }

  const canEdit = batch?.status === 'OPEN'

  return (
    <section className="admin-page">
      <Link className="admin-back-link" to="/admin/producao">
        <ArrowLeft size={17} aria-hidden="true" />
        Voltar para produção
      </Link>

      {error && (
        <p className="admin-alert" role="alert">
          {error}
        </p>
      )}

      {loading && !batch ? (
        <p className="admin-loading">Carregando lote...</p>
      ) : batch ? (
        <>
          <div className="admin-page-heading admin-batch-heading">
            <div>
              <p className="admin-eyebrow">Lote de produção</p>
              <h1>{batch.productName}</h1>
              <p>
                Opção: {batch.selectedOption || 'Sem opção'} · Criado em{' '}
                {formatDate(batch.createdAt)}
              </p>
            </div>
            <div className="admin-batch-actions">
              <span
                className={`admin-status-badge ${batch.status === 'OPEN' ? 'is-open' : 'is-closed'}`}
              >
                {batch.status === 'OPEN' ? 'Aberto' : 'Encerrado'}
              </span>
              {canEdit && (
                <button
                  className="admin-button admin-button-primary"
                  disabled={closingBatch}
                  onClick={() => void handleCloseBatch()}
                  type="button"
                >
                  <LockKeyhole size={17} aria-hidden="true" />
                  {closingBatch ? 'Encerrando...' : 'Encerrar lote'}
                </button>
              )}
              <button
                aria-label="Atualizar lote"
                className="admin-icon-button admin-refresh-button"
                disabled={loading}
                onClick={() => {
                  setLoading(true)
                  setError(null)
                  void loadBatch()
                }}
                title="Atualizar"
                type="button"
              >
                <RotateCw size={17} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="admin-batch-meta">
            <span>
              <strong>{batch.pagination.total}</strong> unidade(s)
            </span>
            <span>
              Produto ID: <code>{batch.productId}</code>
            </span>
          </div>

          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div>
                <h2>Unidades do lote</h2>
                <p>Atualize status, reservas e consulte o histórico.</p>
              </div>
            </div>

            <div className="admin-table-scroll">
              <table className="admin-table admin-unit-table">
                <thead>
                  <tr>
                    <th>Unidade</th>
                    <th>Pedido</th>
                    <th>Status</th>
                    <th>Reserva</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {batch.units.map((unit) => (
                    <UnitRows
                      key={unit.id}
                      allocationInput={allocationInputs[unit.id] ?? ''}
                      canEdit={canEdit ?? false}
                      editingAllocation={editingAllocationId === unit.id}
                      history={historyUnitId === unit.id ? history : null}
                      busy={busyUnitId === unit.id}
                      onAllocationInputChange={(value) =>
                        setAllocationInputs((current) => ({
                          ...current,
                          [unit.id]: value,
                        }))
                      }
                      onChangeAllocation={() => void changeAllocation(unit)}
                      onChangeStatus={(status) =>
                        void changeStatus(unit, status)
                      }
                      onHistory={() => void toggleHistory(unit.id)}
                      onToggleAllocation={() => {
                        if (editingAllocationId === unit.id) {
                          setEditingAllocationId(null)
                        } else {
                          setAllocationInputs((inputs) => ({
                            ...inputs,
                            [unit.id]: unit.orderItemId ?? '',
                          }))
                          setEditingAllocationId(unit.id)
                        }
                      }}
                      unit={unit}
                    />
                  ))}
                  {!loading && batch.units.length === 0 && (
                    <tr>
                      <td className="admin-empty-cell" colSpan={5}>
                        Este lote ainda não possui unidades.
                      </td>
                    </tr>
                  )}
                  {loading && (
                    <tr>
                      <td className="admin-empty-cell" colSpan={5}>
                        Atualizando unidades...
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {batch.pagination.totalPages > 1 && (
              <div className="admin-pagination">
                <span>
                  Página {batch.pagination.page} de{' '}
                  {batch.pagination.totalPages}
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
                      loading || page >= batch.pagination.totalPages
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
        </>
      ) : (
        <p className="admin-empty-message">
          Não foi possível carregar este lote.
        </p>
      )}
    </section>
  )
}

function UnitRows({
  unit,
  canEdit,
  busy,
  editingAllocation,
  allocationInput,
  history,
  onChangeStatus,
  onToggleAllocation,
  onAllocationInputChange,
  onChangeAllocation,
  onHistory,
}: {
  unit: ProductionUnit
  canEdit: boolean
  busy: boolean
  editingAllocation: boolean
  allocationInput: string
  history: ProductionUnitHistoryItem[] | null
  onChangeStatus: (status: ProductionStatus) => void
  onToggleAllocation: () => void
  onAllocationInputChange: (value: string) => void
  onChangeAllocation: () => void
  onHistory: () => void
}) {
  return (
    <>
      <tr>
        <td>
          <strong>{unit.productName}</strong>
          <small className="admin-table-subtext">
            {unit.selectedOption || 'Sem opção'} ·{' '}
            {unit.origin === 'SURPLUS' ? 'Excedente' : 'Pedido'}
          </small>
        </td>
        <td>
          {unit.orderItem ? (
            <>
              <span>{unit.orderItem.orderId.slice(0, 8)}…</span>
              <small className="admin-table-subtext">
                Pedido {unit.orderItem.order.status.toLowerCase()}
              </small>
            </>
          ) : (
            '—'
          )}
        </td>
        <td>
          <span className={`admin-unit-status is-${unit.status.toLowerCase()}`}>
            {statusLabels[unit.status]}
          </span>
          {canEdit && (
            <select
              aria-label={`Status da unidade ${unit.id.slice(0, 8)}`}
              className="admin-inline-select"
              disabled={busy}
              onChange={(event) =>
                onChangeStatus(event.target.value as ProductionStatus)
              }
              value={unit.status}
            >
              <option value="PENDING">Aguardando</option>
              <option value="IN_PROGRESS">Em produção</option>
              <option value="COMPLETED">Concluída</option>
            </select>
          )}
        </td>
        <td>
          <span
            className={`admin-status-badge ${unit.allocationStatus === 'RESERVED' ? 'is-reserved' : 'is-available'}`}
          >
            {unit.allocationStatus === 'RESERVED' ? 'Reservada' : 'Disponível'}
          </span>
        </td>
        <td>
          <div className="admin-unit-actions">
            {canEdit && unit.status !== 'COMPLETED' && (
              <button
                className="admin-text-button"
                disabled={busy}
                onClick={onToggleAllocation}
                type="button"
              >
                {editingAllocation ? 'Cancelar' : 'Alterar reserva'}
              </button>
            )}
            <button
              aria-label="Ver histórico da unidade"
              className="admin-icon-button"
              onClick={onHistory}
              title="Histórico"
              type="button"
            >
              <History size={17} aria-hidden="true" />
            </button>
          </div>
        </td>
      </tr>
      {editingAllocation && canEdit && (
        <tr className="admin-expanded-row">
          <td colSpan={5}>
            <div className="admin-allocation-form">
              <label>
                ID do item do pedido
                <input
                  onChange={(event) =>
                    onAllocationInputChange(event.target.value)
                  }
                  placeholder="UUID do item; vazio libera a unidade"
                  value={allocationInput}
                />
              </label>
              {unit.orderItemId && (
                <button
                  className="admin-button admin-button-secondary"
                  disabled={busy}
                  onClick={() => onAllocationInputChange('')}
                  type="button"
                >
                  Limpar
                </button>
              )}
              <button
                className="admin-button admin-button-primary"
                disabled={busy}
                onClick={onChangeAllocation}
                type="button"
              >
                <Check size={16} aria-hidden="true" />
                Salvar reserva
              </button>
            </div>
            <p className="admin-field-hint">
              O backend valida produto, opção, status do pedido e quantidade
              reservada.
            </p>
          </td>
        </tr>
      )}
      {history && (
        <tr className="admin-expanded-row">
          <td colSpan={5}>
            <div className="admin-history-list">
              <strong>Histórico da unidade</strong>
              {history.length === 0 ? (
                <p>Nenhuma alteração registrada.</p>
              ) : (
                history.map((entry) => (
                  <p key={entry.id}>
                    <span>{formatDate(entry.createdAt)}</span>
                    <span>
                      {entry.action === 'STATUS_CHANGED'
                        ? `Status: ${entry.previousStatus ? statusLabels[entry.previousStatus] : '—'} → ${entry.newStatus ? statusLabels[entry.newStatus] : '—'}`
                        : entry.action === 'ALLOCATION_CHANGED'
                          ? `Reserva: ${entry.previousAllocationStatus ?? '—'} → ${entry.newAllocationStatus ?? '—'}`
                          : 'Unidade criada'}
                    </span>
                    <span>{entry.admin?.name ?? entry.actor}</span>
                  </p>
                ))
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  )
}
