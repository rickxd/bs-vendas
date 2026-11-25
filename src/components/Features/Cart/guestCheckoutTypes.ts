import type { OrderFulfillmentType } from '../../../services/order.service'

export interface GuestCheckoutInfo {
  name: string
  email: string
  phone: string
  fulfillmentType: OrderFulfillmentType
  postalCode: string
  street: string
  addressNumber: string
  complement: string
  neighborhood: string
  city: string
  state: string
}
