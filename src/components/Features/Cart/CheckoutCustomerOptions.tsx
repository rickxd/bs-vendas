import { useState, type FormEvent } from 'react'
import type { GuestCheckoutInfo } from './guestCheckoutTypes'

type AccountMode = 'login' | 'register'

interface CheckoutCustomerOptionsProps {
  guestInfo: GuestCheckoutInfo | null
  onGuestContinue: (guestInfo: GuestCheckoutInfo) => boolean
}

function preventSubmission(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()
}

export function CheckoutCustomerOptions({
  guestInfo,
  onGuestContinue,
}: CheckoutCustomerOptionsProps) {
  const [accountMode, setAccountMode] = useState<AccountMode>('login')
  const [accountNotice, setAccountNotice] = useState('')
  const [guestNotice, setGuestNotice] = useState('')

  const handleAccountSubmit = (event: FormEvent<HTMLFormElement>) => {
    preventSubmission(event)
    setAccountNotice(
      accountMode === 'login'
        ? 'Os dados foram validados neste formulário, mas o login ainda não está conectado.'
        : 'Os dados foram validados neste formulário, mas o cadastro ainda não está conectado.',
    )
  }

  const handleGuestSubmit = (event: FormEvent<HTMLFormElement>) => {
    preventSubmission(event)
    const formData = new FormData(event.currentTarget)
    const nextGuestInfo: GuestCheckoutInfo = {
      name: String(formData.get('guest-name')).trim(),
      email: String(formData.get('guest-email')).trim(),
      phone: String(formData.get('guest-phone')).replace(/\D/g, ''),
      postalCode: String(formData.get('guest-postal-code')).trim(),
      street: String(formData.get('guest-street')).trim(),
      addressNumber: String(formData.get('guest-address-number')).trim(),
      complement: String(formData.get('guest-complement')).trim(),
    }

    setGuestNotice(
      onGuestContinue(nextGuestInfo)
        ? ''
        : 'Não foi possível salvar seus dados temporários. Verifique o aviso de armazenamento e tente novamente.',
    )
  }

  return (
    <section className="checkout-customer-options" aria-label="Identificação do cliente">
      <div className="checkout-customer-panel">
        <span className="checkout-panel-index">01 / CLIENTE CADASTRADO</span>
        <h2>ENTRE NA SUA CONTA</h2>
        <p className="checkout-panel-description">
          Acesse sua conta ou crie um cadastro para continuar.
        </p>

        <div className="account-mode-switch" aria-label="Escolha uma opção">
          <button
            type="button"
            className={accountMode === 'login' ? 'active' : ''}
            aria-pressed={accountMode === 'login'}
            onClick={() => {
              setAccountMode('login')
              setAccountNotice('')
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
              setAccountNotice('')
            }}
          >
            CRIAR CONTA
          </button>
        </div>

        <form className="checkout-form" onSubmit={handleAccountSubmit}>
          {accountMode === 'register' && (
            <label>
              Nome completo
              <input
                type="text"
                name="account-name"
                autoComplete="name"
                minLength={2}
                required
              />
            </label>
          )}
          <label>
            E-mail
            <input
              type="email"
              name="account-email"
              autoComplete="email"
              required
            />
          </label>
          <label>
            Senha
            <input
              type="password"
              name="account-password"
              autoComplete={
                accountMode === 'login' ? 'current-password' : 'new-password'
              }
              minLength={8}
              required
            />
          </label>
          <button type="submit" className="cart-primary-button">
            {accountMode === 'login' ? 'ENTRAR' : 'CRIAR CONTA'}
          </button>
          {accountNotice && (
            <p className="checkout-form-notice" role="status">
              {accountNotice}
            </p>
          )}
        </form>
        <p className="checkout-demo-note">
          A autenticação ainda não está disponível. Os dados não são enviados.
        </p>
      </div>

      <div className="checkout-customer-panel">
        <span className="checkout-panel-index">02 / COMPRA COMO VISITANTE</span>
        <h2>CONTINUE COMO VISITANTE</h2>
        <p className="checkout-panel-description">
          Informe seus dados para preparar a entrega do pedido.
        </p>

        <form className="checkout-form guest-checkout-form" onSubmit={handleGuestSubmit}>
          <label>
            Nome completo
            <input
              type="text"
              name="guest-name"
              autoComplete="name"
              minLength={2}
              defaultValue={guestInfo?.name ?? ''}
              required
            />
          </label>
          <label>
            E-mail
            <input
              type="email"
              name="guest-email"
              autoComplete="email"
              defaultValue={guestInfo?.email ?? ''}
              required
            />
          </label>
          <label>
            Telefone
            <input
              type="tel"
              name="guest-phone"
              autoComplete="tel"
              inputMode="numeric"
              placeholder="11987654321"
              minLength={10}
              maxLength={11}
              pattern="[0-9]{10,11}"
              title="Informe o DDD e o número do telefone, somente com números."
              defaultValue={guestInfo?.phone ?? ''}
              required
            />
          </label>
          <label>
            CEP
            <input
              type="text"
              name="guest-postal-code"
              autoComplete="postal-code"
              inputMode="numeric"
              placeholder="00000-000"
              maxLength={9}
              pattern="[0-9]{5}-?[0-9]{3}"
              title="Informe um CEP válido com 8 números."
              defaultValue={guestInfo?.postalCode ?? ''}
              required
            />
          </label>
          <label className="guest-address-field">
            Rua e avenida
            <input
              type="text"
              name="guest-street"
              autoComplete="street-address"
              defaultValue={guestInfo?.street ?? ''}
              required
            />
          </label>
          <label>
            Número
            <input
              type="text"
              name="guest-address-number"
              autoComplete="off"
              defaultValue={guestInfo?.addressNumber ?? ''}
              required
            />
          </label>
          <label>
            Complemento <span className="optional-field">(opcional)</span>
            <input
              type="text"
              name="guest-complement"
              autoComplete="address-line2"
              defaultValue={guestInfo?.complement ?? ''}
            />
          </label>
          <button type="submit" className="cart-primary-button">
            IR PARA PAGAMENTO
          </button>
          {guestNotice && (
            <p className="checkout-form-notice" role="status">
              {guestNotice}
            </p>
          )}
        </form>
        <p className="checkout-demo-note">
          Protótipo: seus dados de entrega ficam salvos neste navegador por até
          24 horas para continuar o checkout. Eles não são enviados a um servidor.
        </p>
      </div>
    </section>
  )
}
