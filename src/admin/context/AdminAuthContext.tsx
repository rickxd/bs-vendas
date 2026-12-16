import {
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { ApiError } from '@/services/api'
import {
  AdminAuthContext,
  type AdminAuthStatus,
} from './adminAuthContextInstance'
import {
  getCurrentAdmin,
  loginAdmin,
  logoutAdmin,
  type AdminUser,
} from '../services/admin-auth.service'

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'Não foi possível concluir a operação administrativa.'
}

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<AdminUser | null>(null)
  const [status, setStatus] = useState<AdminAuthStatus>('idle')
  const [error, setError] = useState<string | null>(null)

  const checkSession = useCallback(async () => {
    setStatus('loading')
    setError(null)

    try {
      const response = await getCurrentAdmin()
      setAdmin(response.admin)
      setStatus('authenticated')
      return true
    } catch (sessionError) {
      setAdmin(null)

      if (sessionError instanceof ApiError && sessionError.status === 401) {
        setStatus('unauthenticated')
        return false
      }

      setError(getErrorMessage(sessionError))
      setStatus('error')
      return false
    }
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    setStatus('loading')
    setError(null)

    try {
      const response = await loginAdmin(email, password)
      setAdmin(response.admin)
      setStatus('authenticated')
    } catch (loginError) {
      setAdmin(null)
      setStatus('unauthenticated')
      throw loginError
    }
  }, [])

  const signOut = useCallback(async () => {
    setError(null)
    try {
      await logoutAdmin()
      setAdmin(null)
      setStatus('unauthenticated')
    } catch (logoutError) {
      setError(getErrorMessage(logoutError))
      throw logoutError
    }
  }, [])

  const value = useMemo(
    () => ({ admin, status, error, checkSession, signIn, signOut }),
    [admin, status, error, checkSession, signIn, signOut],
  )

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  )
}
