import { ArrowRight, Boxes } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAdminAuth } from '../context/useAdminAuth'

interface LoginLocationState {
  from?: string
}

export function AdminLoginPage() {
  const { status, error: sessionError, checkSession, signIn } = useAdminAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const destination =
    (location.state as LoginLocationState | null)?.from ?? '/admin/producao'

  useEffect(() => {
    if (status === 'idle') void checkSession()
  }, [status, checkSession])

  useEffect(() => {
    if (status === 'authenticated') {
      navigate(destination, { replace: true })
    }
  }, [status, destination, navigate])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setFormError(null)

    try {
      await signIn(email, password)
      navigate(destination, { replace: true })
    } catch (loginError) {
      setFormError(
        loginError instanceof Error
          ? loginError.message
          : 'Não foi possível entrar. Tente novamente.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="admin-login-page">
      <section className="admin-login-card">
        <div className="admin-login-heading">
          <span className="admin-brand-mark">
            <Boxes size={22} aria-hidden="true" />
          </span>
          <p className="admin-eyebrow">Área restrita</p>
          <h1>Acessar painel</h1>
          <p>Entre com suas credenciais administrativas.</p>
        </div>

        {(formError || (status === 'error' && sessionError)) && (
          <p className="admin-alert" role="alert">
            {formError ?? `Não foi possível verificar a sessão: ${sessionError}`}
          </p>
        )}

        <form className="admin-login-form" onSubmit={handleSubmit}>
          <label>
            E-mail
            <input
              autoComplete="username"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </label>
          <label>
            Senha
            <input
              autoComplete="current-password"
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </label>
          <button
            className="admin-button admin-button-primary admin-login-submit"
            disabled={submitting}
            type="submit"
          >
            {submitting ? 'Entrando...' : 'Entrar'}
            {!submitting && <ArrowRight size={17} aria-hidden="true" />}
          </button>
        </form>

        <Link className="admin-back-link" to="/">
          Voltar para a loja
        </Link>
      </section>
    </main>
  )
}
