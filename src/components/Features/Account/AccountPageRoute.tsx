import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, LogOut, Trash2 } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { formatCurrency } from '../../../utils/currency'
import {
  createCustomerAddress,
  deleteCustomerAddress,
  getCustomerAddresses,
  getCustomerOrder,
  getCustomerOrders,
  updateCustomerAddress,
  type CustomerAddress,
  type CustomerAddressPayload,
  type CustomerOrder,
} from '../../../services/customer.service'
import { CustomerAccountForm } from './CustomerAccountForm'
import { useAuth } from './useAuth'

function formatStatus(status: string) {
  const labels: Record<string, string> = {
    PENDING_PAYMENT: 'Aguardando pagamento',
    PAID: 'Pago',
    PROCESSING: 'Em preparação',
    COMPLETED: 'Concluído',
    CANCELLED: 'Cancelado',
    PENDING: 'Pendente',
    APPROVED: 'Aprovado',
    DECLINED: 'Recusado',
    EXPIRED: 'Expirado',
    FAILED: 'Falhou',
  }
  return labels[status] ?? status
}

function formatMoney(value: string | number) {
  return formatCurrency(typeof value === 'number' ? value : Number(value))
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function getAddressPayload(form: HTMLFormElement): CustomerAddressPayload {
  const formData = new FormData(form)
  const value = (name: string) => String(formData.get(name) ?? '').trim()
  return {
    label: value('address-label'),
    zipCode: value('address-zip-code'),
    street: value('address-street'),
    number: value('address-number'),
    complement: value('address-complement') || null,
    neighborhood: value('address-neighborhood'),
    city: value('address-city'),
    state: value('address-state').toUpperCase(),
    isDefault: formData.get('address-default') === 'on',
  }
}

export function AccountPageRoute() {
  const { orderId } = useParams()
  const { customer, isLoading: isAuthLoading, logout } = useAuth()
  const [orders, setOrders] = useState<CustomerOrder[]>([])
  const [selectedOrder, setSelectedOrder] = useState<CustomerOrder | null>(null)
  const [loadedOrderId, setLoadedOrderId] = useState<string | null>(null)
  const [addresses, setAddresses] = useState<CustomerAddress[]>([])
  const [loadedCustomerId, setLoadedCustomerId] = useState<string | null>(null)
  const [editingAddress, setEditingAddress] = useState<CustomerAddress | null>(
    null,
  )
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!customer) return

    let isMounted = true

    const loadAccountData = async () => {
      try {
        const [customerOrders, customerAddresses] = await Promise.all([
          getCustomerOrders(),
          getCustomerAddresses(),
        ])
        if (!isMounted) return
        setOrders(customerOrders)
        setAddresses(customerAddresses)
        setLoadedCustomerId(customer.id)
        setError('')

        if (!orderId) {
          setSelectedOrder(null)
          setLoadedOrderId(null)
          return
        }

        try {
          const order = await getCustomerOrder(orderId)
          if (!isMounted) return
          setSelectedOrder(order)
          setLoadedOrderId(orderId)
        } catch (orderError) {
          if (!isMounted) return
          setSelectedOrder(null)
          setLoadedOrderId(orderId)
          throw orderError
        }
      } catch (loadError) {
        if (!isMounted) return
        console.error('Falha ao carregar os dados da conta.', loadError)
        setError(
          loadError instanceof Error
            ? loadError.message
            : 'Não foi possível carregar sua conta.',
        )
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    void loadAccountData()
    return () => {
      isMounted = false
    }
  }, [customer, orderId])

  const refreshAddresses = async () => {
    setAddresses(await getCustomerAddresses())
  }

  const handleAddressSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return

    setIsSubmitting(true)
    setError('')
    setNotice('')
    const form = event.currentTarget
    const payload = getAddressPayload(form)
    try {
      if (editingAddress) {
        await updateCustomerAddress(editingAddress.id, payload)
        setNotice('Endereço atualizado.')
      } else {
        await createCustomerAddress(payload)
        setNotice('Endereço salvo.')
      }
      setEditingAddress(null)
      form.reset()
      await refreshAddresses()
    } catch (saveError) {
      console.error('Falha ao salvar o endereço.', saveError)
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Não foi possível salvar o endereço.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteAddress = async (addressId: string) => {
    setError('')
    setNotice('')
    try {
      await deleteCustomerAddress(addressId)
      await refreshAddresses()
      if (editingAddress?.id === addressId) setEditingAddress(null)
      setNotice('Endereço removido.')
    } catch (deleteError) {
      console.error('Falha ao remover o endereço.', deleteError)
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : 'Não foi possível remover o endereço.',
      )
    }
  }

  const handleSetDefaultAddress = async (address: CustomerAddress) => {
    setError('')
    setNotice('')
    try {
      await updateCustomerAddress(address.id, { isDefault: true })
      await refreshAddresses()
      setNotice('Endereço padrão atualizado.')
    } catch (updateError) {
      console.error('Falha ao definir o endereço padrão.', updateError)
      setError(
        updateError instanceof Error
          ? updateError.message
          : 'Não foi possível atualizar o endereço padrão.',
      )
    }
  }

  const handleLogout = async () => {
    setError('')
    try {
      await logout()
    } catch (logoutError) {
      console.error('Falha ao encerrar a sessão.', logoutError)
      setError(
        logoutError instanceof Error
          ? logoutError.message
          : 'Não foi possível encerrar sua sessão.',
      )
    }
  }

  if (isAuthLoading) {
    return (
      <main className="checkout-page">
        <div className="checkout-container">Carregando sua conta...</div>
      </main>
    )
  }

  if (!customer) {
    return (
      <main className="checkout-page">
        <div className="checkout-container account-access-container">
          <Link className="checkout-back" to="/">
            <ArrowLeft size={17} /> VOLTAR À LOJA
          </Link>
          <span className="section-index">
            <i /> ÁREA DO CLIENTE
          </span>
          <h1>MINHA CONTA.</h1>
          {error && (
            <p
              className="checkout-form-notice checkout-form-error"
              role="alert"
            >
              {error}
            </p>
          )}
          <CustomerAccountForm />
        </div>
      </main>
    )
  }

  const accountDataReady = loadedCustomerId === customer.id
  const accountOrders = accountDataReady ? orders : []
  const accountAddresses = accountDataReady ? addresses : []
  const accountOrder =
    accountDataReady && loadedOrderId === orderId ? selectedOrder : null

  return (
    <main className="checkout-page">
      <div className="checkout-container account-container">
        <Link className="checkout-back" to="/">
          <ArrowLeft size={17} /> VOLTAR À LOJA
        </Link>
        <span className="section-index">
          <i /> ÁREA DO CLIENTE
        </span>
        <div className="account-heading">
          <div>
            <h1>MINHA CONTA.</h1>
            <p>
              Olá, {customer.name}. Aqui você acompanha seus pedidos e
              endereços.
            </p>
          </div>
          <button
            type="button"
            className="cart-secondary-button"
            onClick={handleLogout}
          >
            <LogOut size={15} /> SAIR
          </button>
        </div>

        {(error || notice) && (
          <p
            className={`checkout-form-notice${error ? ' checkout-form-error' : ''}`}
            role={error ? 'alert' : 'status'}
          >
            {error || notice}
          </p>
        )}

        {isLoading || !accountDataReady ? (
          <p>Carregando dados da conta...</p>
        ) : (
          <div className="account-content-grid">
            <section className="checkout-customer-panel account-orders">
              <span className="checkout-panel-index">SEUS PEDIDOS</span>
              <h2>HISTÓRICO DE COMPRAS</h2>
              {accountOrders.length === 0 ? (
                <p className="checkout-panel-description">
                  Ainda não há pedidos vinculados a esta conta.
                </p>
              ) : (
                <ul className="account-order-list">
                  {accountOrders.map((order) => (
                    <li key={order.id}>
                      <Link
                        to={`/minha-conta/pedidos/${encodeURIComponent(order.id)}`}
                        className="account-order-link"
                      >
                        <span>
                          <strong>Pedido #{order.id.slice(0, 8)}</strong>
                          <small>{formatDate(order.createdAt)}</small>
                        </span>
                        <span>
                          <strong>{formatMoney(order.totalValue)}</strong>
                          <small>{formatStatus(order.status)}</small>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="checkout-customer-panel account-addresses">
              <span className="checkout-panel-index">SEUS ENDEREÇOS</span>
              <h2>ENDEREÇOS SALVOS</h2>
              {accountAddresses.length > 0 && (
                <ul className="account-address-list">
                  {accountAddresses.map((address) => (
                    <li key={address.id}>
                      <div>
                        <strong>
                          {address.label}
                          {address.isDefault ? ' · PADRÃO' : ''}
                        </strong>
                        <p>
                          {address.street}, {address.number}
                          {address.complement ? `, ${address.complement}` : ''}
                          <br />
                          {address.neighborhood}, {address.city} -{' '}
                          {address.state} · {address.zipCode}
                        </p>
                      </div>
                      <div className="account-address-actions">
                        {!address.isDefault && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleSetDefaultAddress(address)
                            }
                          >
                            TORNAR PADRÃO
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setEditingAddress(address)}
                        >
                          EDITAR
                        </button>
                        <button
                          type="button"
                          aria-label={`Remover ${address.label}`}
                          onClick={() => void handleDeleteAddress(address.id)}
                        >
                          <Trash2 size={14} /> REMOVER
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <form
                className="checkout-form account-address-form"
                onSubmit={handleAddressSubmit}
              >
                <h3>
                  {editingAddress ? 'EDITAR ENDEREÇO' : 'ADICIONAR ENDEREÇO'}
                </h3>
                <label>
                  Identificação
                  <input
                    key={`label-${editingAddress?.id ?? 'new'}`}
                    name="address-label"
                    maxLength={80}
                    defaultValue={editingAddress?.label ?? ''}
                    required
                  />
                </label>
                <label>
                  CEP
                  <input
                    key={`zip-${editingAddress?.id ?? 'new'}`}
                    name="address-zip-code"
                    inputMode="numeric"
                    pattern="[0-9]{5}-?[0-9]{3}"
                    maxLength={9}
                    defaultValue={editingAddress?.zipCode ?? ''}
                    required
                  />
                </label>
                <label className="guest-address-field">
                  Rua e avenida
                  <input
                    key={`street-${editingAddress?.id ?? 'new'}`}
                    name="address-street"
                    maxLength={150}
                    defaultValue={editingAddress?.street ?? ''}
                    required
                  />
                </label>
                <label>
                  Número
                  <input
                    key={`number-${editingAddress?.id ?? 'new'}`}
                    name="address-number"
                    maxLength={20}
                    defaultValue={editingAddress?.number ?? ''}
                    required
                  />
                </label>
                <label>
                  Complemento
                  <input
                    key={`complement-${editingAddress?.id ?? 'new'}`}
                    name="address-complement"
                    maxLength={100}
                    defaultValue={editingAddress?.complement ?? ''}
                  />
                </label>
                <label>
                  Bairro
                  <input
                    key={`neighborhood-${editingAddress?.id ?? 'new'}`}
                    name="address-neighborhood"
                    maxLength={100}
                    defaultValue={editingAddress?.neighborhood ?? ''}
                    required
                  />
                </label>
                <label>
                  Cidade
                  <input
                    key={`city-${editingAddress?.id ?? 'new'}`}
                    name="address-city"
                    maxLength={100}
                    defaultValue={editingAddress?.city ?? ''}
                    required
                  />
                </label>
                <label>
                  Estado (UF)
                  <input
                    key={`state-${editingAddress?.id ?? 'new'}`}
                    name="address-state"
                    pattern="[A-Za-z]{2}"
                    maxLength={2}
                    defaultValue={editingAddress?.state ?? ''}
                    required
                  />
                </label>
                <label className="account-default-checkbox">
                  <input
                    key={`default-${editingAddress?.id ?? 'new'}`}
                    type="checkbox"
                    name="address-default"
                    defaultChecked={
                      editingAddress?.isDefault ?? accountAddresses.length === 0
                    }
                  />
                  Usar como endereço padrão
                </label>
                <div className="account-address-form-actions">
                  <button
                    type="submit"
                    className="cart-primary-button"
                    disabled={isSubmitting}
                  >
                    {isSubmitting
                      ? 'SALVANDO...'
                      : editingAddress
                        ? 'SALVAR ALTERAÇÕES'
                        : 'SALVAR ENDEREÇO'}
                  </button>
                  {editingAddress && (
                    <button
                      type="button"
                      className="cart-secondary-button"
                      onClick={() => setEditingAddress(null)}
                    >
                      CANCELAR
                    </button>
                  )}
                </div>
              </form>
            </section>

            {orderId && accountOrder && (
              <section className="checkout-customer-panel account-order-detail">
                <Link className="checkout-back" to="/minha-conta">
                  <ArrowLeft size={17} /> TODOS OS PEDIDOS
                </Link>
                <span className="checkout-panel-index">DETALHES DO PEDIDO</span>
                <h2>PEDIDO #{accountOrder.id.slice(0, 8)}</h2>
                <p className="checkout-panel-description">
                  {formatDate(accountOrder.createdAt)} ·{' '}
                  {formatStatus(accountOrder.status)}
                </p>
                <ul className="payment-order-items">
                  {accountOrder.items.map((item) => (
                    <li key={item.id}>
                      <span>
                        {item.productName}
                        {item.selectedOption
                          ? ` · ${item.selectedOption}`
                          : ''}{' '}
                        × {item.quantity}
                      </span>
                      <strong>
                        {formatMoney(Number(item.unitPrice) * item.quantity)}
                      </strong>
                    </li>
                  ))}
                </ul>
                <div className="payment-total-line">
                  <span>Subtotal dos produtos</span>
                  <strong>{formatMoney(accountOrder.subtotal)}</strong>
                </div>
                <div className="payment-total-line">
                  <span>Frete</span>
                  <strong>{formatMoney(accountOrder.shippingCost)}</strong>
                </div>
                {accountOrder.shippingCompany &&
                  accountOrder.shippingServiceName && (
                    <div className="payment-total-line">
                      <span>Serviço de entrega</span>
                      <strong>
                        {accountOrder.shippingCompany}{' '}
                        {accountOrder.shippingServiceName}
                      </strong>
                    </div>
                  )}
                <div className="payment-total-line payment-grand-total">
                  <span>Total do pedido</span>
                  <strong>{formatMoney(accountOrder.totalValue)}</strong>
                </div>
                <div className="payment-total-line">
                  <span>Pagamento</span>
                  <strong>
                    {accountOrder.payments
                      .map(
                        (payment) =>
                          `${payment.method}: ${formatStatus(payment.status)}`,
                      )
                      .join(' · ')}
                  </strong>
                </div>
                {accountOrder.fulfillmentType === 'DELIVERY' && (
                  <p>
                    Entrega: {accountOrder.deliveryStreet},{' '}
                    {accountOrder.deliveryNumber}
                    {accountOrder.deliveryComplement
                      ? `, ${accountOrder.deliveryComplement}`
                      : ''}
                    {' — '}
                    {accountOrder.deliveryNeighborhood},{' '}
                    {accountOrder.deliveryCity} - {accountOrder.deliveryState}
                    {' · '}
                    {accountOrder.deliveryZipCode}
                  </p>
                )}
              </section>
            )}
          </div>
        )}
      </div>
    </main>
  )
}
