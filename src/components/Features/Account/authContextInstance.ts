import { createContext } from 'react'
import type {
  CustomerAccount,
  LoginCustomerPayload,
  RegisterCustomerPayload,
} from '../../../services/customer.service'

export interface AuthContextValue {
  customer: CustomerAccount | null
  isLoading: boolean
  loadError: string | null
  login: (payload: LoginCustomerPayload) => Promise<void>
  register: (payload: RegisterCustomerPayload) => Promise<void>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
