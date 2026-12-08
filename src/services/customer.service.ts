import { apiFetch } from './api'
import type {
  ApiMoney,
  OrderFulfillmentType,
  ApiPaymentMethod,
} from './order.service'

export interface CustomerAccount {
  id: string
  name: string
  email: string
  phone: string
}

export interface CustomerAddress {
  id: string
  label: string
  zipCode: string
  street: string
  number: string
  complement: string | null
  neighborhood: string
  city: string
  state: string
  isDefault: boolean
}

export type CustomerAddressPayload = Omit<CustomerAddress, 'id'> & {
  isDefault?: boolean
}

export interface CustomerOrder {
  id: string
  customerName: string
  customerEmail: string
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
  shippingServiceId: number | null
  shippingServiceName: string | null
  shippingCompany: string | null
  shippingDeliveryTime: number | null
  createdAt: string
  items: {
    id: string
    productName: string
    quantity: number
    unitPrice: ApiMoney
    selectedOption: string | null
  }[]
  payments: {
    method: ApiPaymentMethod
    status: string
    amount: ApiMoney
  }[]
}

export interface RegisterCustomerPayload {
  name: string
  email: string
  phone: string
  password: string
}

export interface LoginCustomerPayload {
  email: string
  password: string
}

export function getCurrentCustomer() {
  return apiFetch<{ customer: CustomerAccount }>('/auth/me')
}

export function registerCustomer(payload: RegisterCustomerPayload) {
  return apiFetch<{ customer: CustomerAccount }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function loginCustomer(payload: LoginCustomerPayload) {
  return apiFetch<{ customer: CustomerAccount }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function logoutCustomer() {
  return apiFetch<void>('/auth/logout', { method: 'POST' })
}

export function getCustomerAddresses() {
  return apiFetch<CustomerAddress[]>('/account/addresses')
}

export function createCustomerAddress(payload: CustomerAddressPayload) {
  return apiFetch<CustomerAddress>('/account/addresses', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateCustomerAddress(
  addressId: string,
  payload: Partial<CustomerAddressPayload>,
) {
  return apiFetch<CustomerAddress>(
    `/account/addresses/${encodeURIComponent(addressId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  )
}

export function deleteCustomerAddress(addressId: string) {
  return apiFetch<void>(`/account/addresses/${encodeURIComponent(addressId)}`, {
    method: 'DELETE',
  })
}

export function getCustomerOrders() {
  return apiFetch<CustomerOrder[]>('/orders/mine')
}

export function getCustomerOrder(orderId: string) {
  return apiFetch<CustomerOrder>(`/orders/mine/${encodeURIComponent(orderId)}`)
}
