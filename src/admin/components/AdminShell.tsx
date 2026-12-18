import { Boxes, ClipboardList, LogOut } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAdminAuth } from '../context/useAdminAuth'

export function AdminShell({ children }: { children: ReactNode }) {
  const { admin, signOut, error } = useAdminAuth()
  const navigate = useNavigate()
  const [signingOut, setSigningOut] = useState(false)
  const [logoutError, setLogoutError] = useState<string | null>(null)

  async function handleSignOut() {
    setSigningOut(true)
    setLogoutError(null)
    try {
      await signOut()
      navigate('/admin/login', { replace: true })
    } catch (signOutError) {
      setLogoutError(
        signOutError instanceof Error
          ? signOutError.message
          : 'Não foi possível encerrar a sessão.',
      )
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="admin-app">
      <header className="admin-topbar">
        <NavLink className="admin-brand" to="/admin/producao">
          <span className="admin-brand-mark">
            <Boxes size={20} aria-hidden="true" />
          </span>
          <span>
            <strong>Bryan Sports</strong>
            <small>Painel administrativo</small>
          </span>
        </NavLink>
        <div className="admin-user">
          <span className="admin-user-name">{admin?.name}</span>
          <button
            className="admin-icon-button"
            disabled={signingOut}
            onClick={() => void handleSignOut()}
            title="Sair"
            type="button"
          >
            <LogOut size={18} aria-hidden="true" />
            <span>{signingOut ? 'Saindo...' : 'Sair'}</span>
          </button>
        </div>
      </header>
      <div className="admin-body">
        <aside className="admin-sidebar">
          <span className="admin-sidebar-label">Operação</span>
          <NavLink
            className={({ isActive }) =>
              `admin-nav-link${isActive ? ' is-active' : ''}`
            }
            to="/admin/producao"
          >
            <Boxes size={18} aria-hidden="true" />
            Produção
          </NavLink>
          <NavLink
            className={({ isActive }) =>
              `admin-nav-link${isActive ? ' is-active' : ''}`
            }
            to="/admin/pedidos"
          >
            <ClipboardList size={18} aria-hidden="true" />
            Pedidos
          </NavLink>
        </aside>
        <main className="admin-main">
          {(logoutError || error) && (
            <p className="admin-alert" role="alert">
              {logoutError ?? error}
            </p>
          )}
          {children}
        </main>
      </div>
    </div>
  )
}
