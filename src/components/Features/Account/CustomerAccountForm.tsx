import { useState, type FormEvent } from 'react'
import { useAuth } from './useAuth'

type AccountMode = 'login' | 'register'

export function CustomerAccountForm() {
  const { customer, isLoading, login, logout, register } = useAuth()
  const [accountMode, setAccountMode] = useState<AccountMode>('login')
  const [notice, setNotice] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return

    const formData = new FormData(event.currentTarget)
    const value = (name: string) => String(formData.get(name) ?? '').trim()
    setIsSubmitting(true)
    setNotice('')

    try {
      if (accountMode === 'login') {
        await login({
          email: value('account-email'),
          password: value('account-password'),
        })
      } else {
        await register({
          name: value('account-name'),
          email: value('account-email'),
          phone: value('account-phone').replace(/\D/g, ''),
          password: value('account-password'),
        })
      }
    } catch (error) {
      console.error('Falha ao autenticar o cliente.', error)
      setNotice(
        error instanceof Error
          ? error.message
          : 'Não foi possível acessar sua conta. Tente novamente.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleLogout = async () => {
    setIsSubmitting(true)
    setNotice('')
    try {
      await logout()
    } catch (error) {
      console.error('Falha ao encerrar a sessão do cliente.', error)
      setNotice(
        error instanceof Error
          ? error.message
          : 'Não foi possível encerrar sua sessão.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="checkout-customer-panel">
      <span className="checkout-panel-index">01 / CONTA DO CLIENTE</span>
      {customer ? (
        <>
          <h2>OLÁ, {customer.name.split(' ')[0]}.</h2>
          <p className="checkout-panel-description">
            {customer.email} · {customer.phone}
          </p>
          <button
            type="button"
            className="cart-secondary-button account-logout-button"
            onClick={handleLogout}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'AGUARDE...' : 'SAIR DA CONTA'}
          </button>
          {notice && (
            <p
              className="checkout-form-notice checkout-form-error"
              role="alert"
            >
              {notice}
            </p>
          )}
        </>
      ) : (
        <>
          <h2>ENTRE NA SUA CONTA</h2>
          <p className="checkout-panel-description">
            Acesse seus pedidos e endereços salvos.
          </p>
          <div className="account-mode-switch" aria-label="Escolha uma opção">
            <button
              type="button"
              className={accountMode === 'login' ? 'active' : ''}
              aria-pressed={accountMode === 'login'}
              onClick={() => {
                setAccountMode('login')
                setNotice('')
              }}
            >
              ENTRAR
            </button>
            <button
              type="button"
              className={accountMode === 'register' ? 'active' : ''}
              aria-pressed={accountMode === 'register'}
              onClick={() => {
                setAccountMode('register')
                setNotice('')
              }}
            >
              CRIAR CONTA
            </button>
          </div>
          <form
            className="checkout-form account-access-form"
            onSubmit={handleSubmit}
            aria-busy={isSubmitting || isLoading}
          >
            {accountMode === 'register' && (
              <>
                <label>
                  Nome completo
                  <input
                    type="text"
                    name="account-name"
                    autoComplete="name"
                    minLength={2}
                    maxLength={150}
                    required
                  />
                </label>
                <label>
                  Telefone
                  <input
                    type="tel"
                    name="account-phone"
                    autoComplete="tel"
                    inputMode="tel"
                    minLength={10}
                    maxLength={20}
                    required
                  />
                </label>
              </>
            )}
            <label className="account-email-field">
              E-mail
              <input
                type="email"
                name="account-email"
                autoComplete="email"
                maxLength={255}
                required
              />
            </label>
            <label className="account-password-field">
              Senha
              <input
                type="password"
                name="account-password"
                autoComplete={
                  accountMode === 'login' ? 'current-password' : 'new-password'
                }
                minLength={8}
                maxLength={128}
                required
              />
            </label>
            <button
              type="submit"
              className="cart-primary-button"
              disabled={isSubmitting || isLoading}
            >
              {isSubmitting
                ? 'AGUARDE...'
                : accountMode === 'login'
                  ? 'ENTRAR'
                  : 'CRIAR CONTA'}
            </button>
            {notice && (
              <p
                className="checkout-form-notice checkout-form-error"
                role="alert"
              >
                {notice}
              </p>
            )}
          </form>
          <p className="checkout-demo-note">
            A verificação de e-mail e a recuperação de senha dependem de um
            serviço de e-mail, ainda não configurado.
          </p>
        </>
      )}
    </div>
  )
}
