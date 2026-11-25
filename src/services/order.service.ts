import { apiFetch } from './api'

export type OrderFulfillmentType = 'DELIVERY' | 'PICKUP'
export type ApiPaymentMethod = 'PIX' | 'CREDIT_CARD'
export type ApiMoney = string | number

export interface CreateOrderPayload {
  customerName: string
  customerEmail: string
  customerPhone: string
  fulfillmentType: OrderFulfillmentType
  paymentMethod: ApiPaymentMethod
  items: {
    productId: string
    quantity: number
    selectedOption: string | null
  }[]
  delivery: {
    zipCode: string
    street: string
    number: string
    complement: string | null
    neighborhood: string
    city: string
    state: string
  } | null
}

export interface ApiOrderResponse {
  id: string
  customerName: string
  customerEmail: string
  customerPhone: string
  fulfillmentType: OrderFulfillmentType
  status: string
  subtotal: ApiMoney
  shippingCost: ApiMoney
  totalValue: ApiMoney
  deliveryZipCode: string | null
  deliveryStreet: string | null
  deliveryNumber: string | null
  deliveryComplement: string | null
  deliveryNeighborhood: string | null
  deliveryCity: string | null
  deliveryState: string | null
  items: {
    id: string
    productId: string
    productName: string
    quantity: number
    unitPrice: ApiMoney
    selectedOption: string | null
  }[]
  payments: {
    id: string
    method: ApiPaymentMethod
    status: string
    amount: ApiMoney
    pixQrCodeData: string | null
    pixExpiresAt: string | null
  }[]
}

export interface ApiOrderStatus {
  id: string
  orderStatus: string
  payments: {
    method: ApiPaymentMethod
    status: string
  }[]
}

export function createOrder(payload: CreateOrderPayload) {
  // Enviamos somente IDs, opções e quantidades: o backend valida os itens e
  // calcula preços, frete e total com os valores persistidos no banco.
  return apiFetch<ApiOrderResponse>('/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function getOrderStatus(orderId: string) {
  return apiFetch<ApiOrderStatus>(
    `/orders/${encodeURIComponent(orderId)}/status`,
  )
}
