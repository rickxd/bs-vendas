import { apiFetch } from '@/services/api'

export type AdminOrderStatus =
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'CANCELLED'

export type AdminPaymentStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'APPROVED'
  | 'DECLINED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'FAILED'

export type AdminPaymentMethod = 'PIX' | 'CREDIT_CARD'
export type AdminFulfillmentType = 'DELIVERY' | 'PICKUP'

export interface AdminOrderHistoryItem {
  id: string
  actor: 'ADMIN'
  action: 'STATUS_CHANGED'
  previousStatus: AdminOrderStatus
  newStatus: AdminOrderStatus
  reason: string | null
  createdAt: string
  admin: {
    id: string
    name: string
  }
}

export interface AdminOrderListItem {
  id: string
  customerName: string
  customerEmail: string
  customerPhone: string
  fulfillmentType: AdminFulfillmentType
  status: AdminOrderStatus
  subtotal: string
  shippingCost: string
  totalValue: string
  createdAt: string
  updatedAt: string
  items: Array<{
    id: string
    productName: string
    quantity: number
    selectedOption: string | null
  }>
  payments: Array<{
    method: AdminPaymentMethod
    status: AdminPaymentStatus
    amount: string
    createdAt: string
  }>
}

export type AdminOrder = Omit<AdminOrderListItem, 'items'> & {
  customerId: string | null
  deliveryZipCode: string | null
  deliveryStreet: string | null
  deliveryNumber: string | null
  deliveryComplement: string | null
  deliveryNeighborhood: string | null
  deliveryCity: string | null
  deliveryState: string | null
  shippingServiceId: number | null
  shippingServiceName: string | null
  shippingCompany: string | null
  shippingDeliveryTime: number | null
  productionEntry: { createdAt: string } | null
  items: Array<{
    id: string
    productId: string
    productName: string
    quantity: number
    unitPrice: string
    selectedOption: string | null
    productionUnits: Array<{
      id: string
      status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED'
      allocationStatus: 'AVAILABLE' | 'RESERVED'
      origin: 'ORDER_DEMAND' | 'SURPLUS'
      completedAt: string | null
    }>
  }>
  adminHistory: AdminOrderHistoryItem[]
}

export interface Pagination {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export interface AdminOrderList {
  items: AdminOrderListItem[]
  pagination: Pagination
}

export interface AdminOrderSummary {
  orders: Record<AdminOrderStatus, number>
}

export function getAdminOrderSummary() {
  return apiFetch<AdminOrderSummary>('/admin/orders/summary')
}

export function listAdminOrders(options: {
  page: number
  pageSize: number
  status?: AdminOrderStatus | 'ALL'
  fulfillmentType?: AdminFulfillmentType | 'ALL'
  paymentStatus?: AdminPaymentStatus | 'ALL'
  paymentMethod?: AdminPaymentMethod | 'ALL'
  dateFrom?: string
  dateTo?: string
  search?: string
}) {
  const query = new URLSearchParams({
    page: String(options.page),
    pageSize: String(options.pageSize),
  })

  if (options.status && options.status !== 'ALL') {
    query.set('status', options.status)
  }
  if (options.fulfillmentType && options.fulfillmentType !== 'ALL') {
    query.set('fulfillmentType', options.fulfillmentType)
  }
  if (options.paymentStatus && options.paymentStatus !== 'ALL') {
    query.set('paymentStatus', options.paymentStatus)
  }
  if (options.paymentMethod && options.paymentMethod !== 'ALL') {
    query.set('paymentMethod', options.paymentMethod)
  }
  if (options.dateFrom) query.set('dateFrom', options.dateFrom)
  if (options.dateTo) query.set('dateTo', options.dateTo)
  if (options.search) query.set('search', options.search)

  return apiFetch<AdminOrderList>(`/admin/orders?${query.toString()}`)
}

export function getAdminOrder(id: string) {
  return apiFetch<AdminOrder>(`/admin/orders/${encodeURIComponent(id)}`)
}

export function updateAdminOrderStatus(
  id: string,
  status: Extract<AdminOrderStatus, 'PROCESSING' | 'COMPLETED'>,
  reason?: string,
) {
  return apiFetch<AdminOrder>(`/admin/orders/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, ...(reason && { reason }) }),
  })
}
