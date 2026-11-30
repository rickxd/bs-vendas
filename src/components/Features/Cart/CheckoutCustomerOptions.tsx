import { useEffect, useState, type FormEvent } from 'react'
import {
  getCustomerAddresses,
  type CustomerAddress,
} from '../../../services/customer.service'
import { CustomerAccountForm } from '../Account/CustomerAccountForm'
import { useAuth } from '../Account/useAuth'
import type { GuestCheckoutInfo } from './guestCheckoutTypes'

interface CheckoutCustomerOptionsProps {
  guestInfo: GuestCheckoutInfo | null
  onGuestContinue: (guestInfo: GuestCheckoutInfo) => Promise<string | null>
}

export function CheckoutCustomerOptions({
  guestInfo,
  onGuestContinue,
}: CheckoutCustomerOptionsProps) {
  const { customer } = useAuth()
  const [addressData, setAddressData] = useState<{
    customerId: string
    addresses: CustomerAddress[]
  } | null>(null)
  const [selectedAddressId, setSelectedAddressId] = useState('')
  const [addressNotice, setAddressNotice] = useState('')
  const [guestNotice, setGuestNotice] = useState('')
  const [fulfillmentType, setFulfillmentType] = useState<
    GuestCheckoutInfo['fulfillmentType']
  >(guestInfo?.fulfillmentType ?? 'DELIVERY')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    let isMounted = true
    if (!customer) return

    getCustomerAddresses()
      .then((savedAddresses) => {
        if (!isMounted) return
        setAddressData({ customerId: customer.id, addresses: savedAddresses })
        const defaultAddress =
          savedAddresses.find((address) => address.isDefault) ??
          savedAddresses[0]
        setSelectedAddressId(defaultAddress?.id ?? '')
      })
      .catch((error: unknown) => {
        if (!isMounted) return
        console.error('Falha ao carregar os endereços salvos.', error)
        setAddressNotice(
          error instanceof Error
            ? error.message
            : 'Não foi possível carregar os endereços salvos.',
        )
      })

    return () => {
      isMounted = false
    }
  }, [customer])

  const addresses =
    addressData && addressData.customerId === customer?.id
      ? addressData.addresses
      : []
  const selectedAddress = addresses.find(
    (address) => address.id === selectedAddressId,
  )

  const handleGuestSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return

    const formData = new FormData(event.currentTarget)
    const fieldValue = (name: string) => String(formData.get(name) ?? '').trim()
    const savedAddressId = String(formData.get('saved-address') ?? '')
    const savedAddress = addresses.find(
      (address) => address.id === savedAddressId,
    )
    const nextGuestInfo: GuestCheckoutInfo = {
      name: customer?.name ?? fieldValue('guest-name'),
      email: customer?.email ?? fieldValue('guest-email'),
      phone: customer?.phone ?? fieldValue('guest-phone').replace(/\D/g, ''),
      fulfillmentType,
      postalCode: savedAddress?.zipCode ?? fieldValue('guest-postal-code'),
      street: savedAddress?.street ?? fieldValue('guest-street'),
      addressNumber: savedAddress?.number ?? fieldValue('guest-address-number'),
      complement: savedAddress?.complement ?? fieldValue('guest-complement'),
      neighborhood:
        savedAddress?.neighborhood ?? fieldValue('guest-neighborhood'),
      city: savedAddress?.city ?? fieldValue('guest-city'),
      state: savedAddress?.state ?? fieldValue('guest-state').toUpperCase(),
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
    <section
      className="checkout-customer-options"
      aria-label="Identificação do cliente"
    >
      <CustomerAccountForm />

      <div className="checkout-customer-panel">
        <span className="checkout-panel-index">
          02 / {customer ? 'ENDEREÇO E ENTREGA' : 'COMPRA COMO VISITANTE'}
        </span>
        <h2>{customer ? 'FINALIZE SEU PEDIDO' : 'CONTINUE COMO VISITANTE'}</h2>
        <p className="checkout-panel-description">
          {customer
            ? 'Use um endereço salvo ou informe os dados de entrega.'
            : 'Informe seus dados e escolha entre receber o pedido ou retirá-lo.'}
        </p>

        <form
          key={selectedAddress?.id ?? 'manual-address'}
          className="checkout-form guest-checkout-form"
          onSubmit={handleGuestSubmit}
          aria-busy={isSubmitting}
        >
          {!customer && (
            <>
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
            </>
          )}
          {customer && addresses.length > 0 && (
            <label className="guest-address-field">
              Endereço salvo
              <select
                name="saved-address"
                value={selectedAddressId}
                onChange={(event) => setSelectedAddressId(event.target.value)}
              >
                {addresses.map((address) => (
                  <option key={address.id} value={address.id}>
                    {address.label} — {address.street}, {address.number}
                  </option>
                ))}
                <option value="">Informar outro endereço</option>
              </select>
            </label>
          )}
          {addressNotice && (
            <p
              className="checkout-form-notice checkout-form-error"
              role="alert"
            >
              {addressNotice}
            </p>
          )}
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
          <fieldset
            className="guest-delivery-fields"
            aria-label="Endereço de entrega"
            hidden={fulfillmentType === 'PICKUP'}
            disabled={fulfillmentType === 'PICKUP' || Boolean(selectedAddress)}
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
                defaultValue={
                  selectedAddress?.zipCode ?? guestInfo?.postalCode ?? ''
                }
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
                defaultValue={
                  selectedAddress?.street ?? guestInfo?.street ?? ''
                }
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
                defaultValue={
                  selectedAddress?.number ?? guestInfo?.addressNumber ?? ''
                }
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
                defaultValue={
                  selectedAddress?.complement ?? guestInfo?.complement ?? ''
                }
              />
            </label>
            <label>
              Bairro
              <input
                type="text"
                name="guest-neighborhood"
                maxLength={100}
                defaultValue={
                  selectedAddress?.neighborhood ?? guestInfo?.neighborhood ?? ''
                }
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
                defaultValue={selectedAddress?.city ?? guestInfo?.city ?? ''}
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
                defaultValue={selectedAddress?.state ?? guestInfo?.state ?? ''}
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
          {customer
            ? 'O pedido ficará vinculado à sua conta e poderá ser consultado no histórico.'
            : 'Os dados são enviados à API para validar e registrar o pedido como visitante.'}
        </p>
      </div>
    </section>
  )
}
