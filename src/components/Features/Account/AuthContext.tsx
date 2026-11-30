import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { ApiError } from '../../../services/api'
import {
  getCurrentCustomer,
  loginCustomer,
  logoutCustomer,
  registerCustomer,
  type CustomerAccount,
  type LoginCustomerPayload,
  type RegisterCustomerPayload,
} from '../../../services/customer.service'
import { AuthContext } from './authContextInstance'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<CustomerAccount | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const refreshCustomer = useCallback(async () => {
    try {
      const result = await getCurrentCustomer()
      setCustomer(result.customer)
      setLoadError(null)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setCustomer(null)
        setLoadError(null)
        return
      }

      console.error('Falha ao carregar a conta do cliente.', error)
      setLoadError(
        error instanceof Error
          ? error.message
          : 'Não foi possível carregar sua conta.',
      )
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      void refreshCustomer()
    }, 0)
    return () => window.clearTimeout(timerId)
  }, [refreshCustomer])

  const login = useCallback(async (payload: LoginCustomerPayload) => {
    const result = await loginCustomer(payload)
    setCustomer(result.customer)
    setLoadError(null)
  }, [])

  const register = useCallback(async (payload: RegisterCustomerPayload) => {
    const result = await registerCustomer(payload)
    setCustomer(result.customer)
    setLoadError(null)
  }, [])

  const logout = useCallback(async () => {
    await logoutCustomer()
    setCustomer(null)
    setLoadError(null)
  }, [])

  const value = useMemo(
    () => ({ customer, isLoading, loadError, login, register, logout }),
    [customer, isLoading, loadError, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
