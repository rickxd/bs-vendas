import { useEffect } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAdminAuth } from '../context/useAdminAuth'
import { AdminShell } from './AdminShell'

export function AdminGuard() {
  const { status, error, checkSession } = useAdminAuth()
  const location = useLocation()

  useEffect(() => {
    if (status === 'idle') void checkSession()
  }, [status, checkSession])

  if (status === 'idle' || status === 'loading') {
    return (
      <main className="admin-screen-state" aria-live="polite">
        Verificando sessão administrativa...
      </main>
    )
  }

  if (status === 'unauthenticated') {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ from: location.pathname }}
      />
    )
  }

  if (status === 'error') {
    return (
      <main className="admin-screen-state">
        <p className="admin-alert" role="alert">
          Não foi possível verificar sua sessão: {error}
        </p>
        <button
          className="admin-button admin-button-primary"
          onClick={() => void checkSession()}
          type="button"
        >
          Tentar novamente
        </button>
      </main>
    )
  }

  return (
    <AdminShell>
      <Outlet />
    </AdminShell>
  )
}
