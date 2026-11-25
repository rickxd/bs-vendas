import { useState, type FormEvent } from 'react'
import type { GuestCheckoutInfo } from './guestCheckoutTypes'

type AccountMode = 'login' | 'register'

interface CheckoutCustomerOptionsProps {
  guestInfo: GuestCheckoutInfo | null
  onGuestContinue: (guestInfo: GuestCheckoutInfo) => Promise<string | null>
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
  const [fulfillmentType, setFulfillmentType] =
    useState<GuestCheckoutInfo['fulfillmentType']>(
      guestInfo?.fulfillmentType ?? 'DELIVERY',
    )
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleAccountSubmit = (event: FormEvent<HTMLFormElement>) => {
    preventSubmission(event)
    setAccountNotice(
      accountMode === 'login'
        ? 'Os dados foram validados neste formulário, mas o login ainda não está conectado.'
        : 'Os dados foram validados neste formulário, mas o cadastro ainda não está conectado.',
    )
  }

  const handleGuestSubmit = async (event: FormEvent<HTMLFormElement>) => {
    preventSubmission(event)
    if (isSubmitting) return

    const formData = new FormData(event.currentTarget)
    const fieldValue = (name: string) =>
      String(formData.get(name) ?? '').trim()
    const nextGuestInfo: GuestCheckoutInfo = {
      name: fieldValue('guest-name'),
      email: fieldValue('guest-email'),
      phone: fieldValue('guest-phone').replace(/\D/g, ''),
      fulfillmentType,
      postalCode: fieldValue('guest-postal-code'),
      street: fieldValue('guest-street'),
      addressNumber: fieldValue('guest-address-number'),
      complement: fieldValue('guest-complement'),
      neighborhood: fieldValue('guest-neighborhood'),
      city: fieldValue('guest-city'),
      state: fieldValue('guest-state').toUpperCase(),
    }

    setIsSubmitting(true)
    try {
      setGuestNotice((await onGuestContinue(nextGuestInfo)) ?? '')
    } catch (error) {
      console.error('Falha ao enviar o pedido.', error)
      setGuestNotice(
        error instanceof Error
          ? error.message
          : 'Não foi possível enviar o pedido. Tente novamente.',
      )
    } finally {
      setIsSubmitting(false)
    }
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
          Informe seus dados e escolha entre receber o pedido ou retirá-lo.
        </p>

        <form
          className="checkout-form guest-checkout-form"
          onSubmit={handleGuestSubmit}
          aria-busy={isSubmitting}
        >
          <label>
            Nome completo
            <input
              type="text"
              name="guest-name"
              autoComplete="name"
              minLength={2}
              maxLength={150}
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
              maxLength={255}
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
          <label className="guest-address-field">
            Forma de recebimento
            <select
              name="guest-fulfillment-type"
              value={fulfillmentType}
              onChange={(event) =>
                setFulfillmentType(
                  event.target.value === 'PICKUP' ? 'PICKUP' : 'DELIVERY',
                )
              }
              required
            >
              <option value="DELIVERY">Entrega</option>
              <option value="PICKUP">Retirada</option>
            </select>
          </label>
          {/* Disabled fields are omitted from FormData for pickup and preserve
              their values if the user switches back to delivery. */}
          <fieldset
            className="guest-delivery-fields"
            aria-label="Endereço de entrega"
            hidden={fulfillmentType === 'PICKUP'}
            disabled={fulfillmentType === 'PICKUP'}
          >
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
                maxLength={150}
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
                maxLength={20}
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
                maxLength={100}
                defaultValue={guestInfo?.complement ?? ''}
              />
            </label>
            <label>
              Bairro
              <input
                type="text"
                name="guest-neighborhood"
                maxLength={100}
                defaultValue={guestInfo?.neighborhood ?? ''}
                required
              />
            </label>
            <label>
              Cidade
              <input
                type="text"
                name="guest-city"
                autoComplete="address-level2"
                maxLength={100}
                defaultValue={guestInfo?.city ?? ''}
                required
              />
            </label>
            <label>
              Estado (UF)
              <input
                type="text"
                name="guest-state"
                autoComplete="address-level1"
                maxLength={2}
                pattern="[A-Za-z]{2}"
                title="Informe a sigla de duas letras do estado."
                defaultValue={guestInfo?.state ?? ''}
                required
              />
            </label>
          </fieldset>
          <button
            type="submit"
            className="cart-primary-button"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'ENVIANDO PEDIDO...' : 'ENVIAR PEDIDO'}
          </button>
          {guestNotice && (
            <p
              className="checkout-form-notice checkout-form-error"
              role="alert"
            >
              {guestNotice}
            </p>
          )}
        </form>
        <p className="checkout-demo-note">
          Os dados são enviados à API para validar e registrar o pedido. A
          confirmação do pagamento ainda não é feita nesta etapa.
        </p>
      </div>
    </section>
  )
}
