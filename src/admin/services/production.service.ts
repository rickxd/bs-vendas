import { apiFetch } from '@/services/api'

export type BatchStatus = 'OPEN' | 'CLOSED'
export type ProductionStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED'
export type AllocationStatus = 'AVAILABLE' | 'RESERVED'

export interface Pagination {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export interface ProductionSummary {
  batches: {
    open: number
    closed: number
  }
  units: {
    pending: number
    inProgress: number
    completed: number
    available: number
    reserved: number
  }
}

export interface ProductionBatch {
  id: string
  productId: string
  productName: string
  selectedOption: string | null
  status: BatchStatus
  createdAt: string
  updatedAt: string
  closedAt: string | null
  _count?: {
    units: number
  }
}

export interface ProductionUnit {
  id: string
  productionBatchId: string
  orderItemId: string | null
  productName: string
  selectedOption: string | null
  origin: 'ORDER_DEMAND' | 'SURPLUS'
  status: ProductionStatus
  allocationStatus: AllocationStatus
  createdAt: string
  updatedAt: string
  completedAt: string | null
  orderItem: {
    id: string
    orderId: string
    order: {
      status: string
    }
  } | null
}

export interface ProductionBatchList {
  items: ProductionBatch[]
  pagination: Pagination
}

export interface ProductionBatchDetail extends ProductionBatch {
  units: ProductionUnit[]
  pagination: Pagination
}

export interface ProductionUnitHistoryItem {
  id: string
  actor: 'ADMIN' | 'SYSTEM'
  action: 'CREATED' | 'STATUS_CHANGED' | 'ALLOCATION_CHANGED'
  previousStatus: ProductionStatus | null
  newStatus: ProductionStatus | null
  previousAllocationStatus: AllocationStatus | null
  newAllocationStatus: AllocationStatus | null
  previousOrderItemId: string | null
  newOrderItemId: string | null
  reason: string | null
  createdAt: string
  admin: {
    id: string
    name: string
  } | null
}

export function getProductionSummary() {
  return apiFetch<ProductionSummary>('/admin/production/summary')
}

export function listProductionBatches(options: {
  page: number
  pageSize: number
  status?: BatchStatus
}) {
  const query = new URLSearchParams({
    page: String(options.page),
    pageSize: String(options.pageSize),
  })
  if (options.status) query.set('status', options.status)

  return apiFetch<ProductionBatchList>(
    `/admin/production/batches?${query.toString()}`,
  )
}

export function getProductionBatch(id: string, page: number, pageSize: number) {
  const query = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  })

  return apiFetch<ProductionBatchDetail>(
    `/admin/production/batches/${encodeURIComponent(id)}?${query.toString()}`,
  )
}

export function closeProductionBatch(id: string) {
  return apiFetch<ProductionBatch>(
    `/admin/production/batches/${encodeURIComponent(id)}/close`,
    { method: 'POST' },
  )
}

export function updateProductionUnitStatus(
  id: string,
  status: ProductionStatus,
) {
  return apiFetch<ProductionUnit>(
    `/admin/production/units/${encodeURIComponent(id)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
  )
}

export function updateProductionUnitAllocation(
  id: string,
  orderItemId: string | null,
) {
  return apiFetch<ProductionUnit>(
    `/admin/production/units/${encodeURIComponent(id)}/allocation`,
    {
      method: 'PATCH',
      body: JSON.stringify({ orderItemId }),
    },
  )
}

export function getProductionUnitHistory(id: string) {
  const query = new URLSearchParams({ page: '1', pageSize: '25' })
  return apiFetch<{
    items: ProductionUnitHistoryItem[]
    pagination: Pagination
  }>(
    `/admin/production/units/${encodeURIComponent(id)}/history?${query.toString()}`,
  )
}
