import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import type { ProductModalProduct } from '../Catalog/ProductModal'
import { CartContext } from './cartContextInstance'
import type { CartItem, PaymentMethod } from './cartTypes'
import type { GuestCheckoutInfo } from './guestCheckoutTypes'

const CART_STORAGE_KEY = 'bs-vendas:cart:v2'
const CART_STORAGE_VERSION = 2
const GUEST_CHECKOUT_STORAGE_KEY = 'bs-vendas:guest-checkout:v1'
const GUEST_CHECKOUT_STORAGE_VERSION = 2
const GUEST_CHECKOUT_TTL_MS = 24 * 60 * 60 * 1000
const STORAGE_ERROR_MESSAGE =
  'Não foi possível salvar a sacola neste navegador. Os itens continuam disponíveis nesta sessão.'
const GUEST_STORAGE_ERROR_MESSAGE =
  'Não foi possível guardar os dados do checkout neste navegador.'

interface CartState {
  items: CartItem[]
  paymentMethod: PaymentMethod
}

interface StoredCart extends CartState {
  version: number
}

interface StoredGuestCheckout {
  version: number
  expiresAt: number
  guestInfo: GuestCheckoutInfo
}

interface InitialCartState {
  cart: CartState
  guestInfo: GuestCheckoutInfo | null
  cartStorageError: string | null
  guestStorageError: string | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isValidPrice(value: unknown): boolean {
  return (
    value === null ||
    (typeof value === 'number' && Number.isFinite(value) && value >= 0)
  )
}

function isValidProduct(value: unknown): value is ProductModalProduct {
  if (!isRecord(value) || !isRecord(value.prices)) return false

  return (
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.image === 'string' &&
    typeof value.description === 'string' &&
    typeof value.saleEnabled === 'boolean' &&
    isValidPrice(value.prices.pix) &&
    isValidPrice(value.prices.creditCard) &&
    (value.prices.pix !== null || value.prices.creditCard !== null)
  )
}

function isValidCartItem(value: unknown): value is CartItem {
  return (
    isRecord(value) &&
    isValidProduct(value.product) &&
    (value.selectedOption === null ||
      typeof value.selectedOption === 'string') &&
    typeof value.quantity === 'number' &&
    Number.isSafeInteger(value.quantity) &&
    value.quantity > 0
  )
}

function isValidStoredCart(value: unknown): value is StoredCart {
  return (
    isRecord(value) &&
    value.version === CART_STORAGE_VERSION &&
    Array.isArray(value.items) &&
    value.items.every(isValidCartItem) &&
    (value.paymentMethod === 'pix' || value.paymentMethod === 'creditCard')
  )
}

function isValidGuestInfo(value: unknown): value is GuestCheckoutInfo {
  if (
    !isRecord(value) ||
    typeof value.name !== 'string' ||
    value.name.trim().length < 2 ||
    value.name.length > 150 ||
    typeof value.email !== 'string' ||
    !value.email.includes('@') ||
    value.email.length > 255 ||
    typeof value.phone !== 'string' ||
    !/^[0-9]{10,11}$/.test(value.phone) ||
    (value.fulfillmentType !== 'DELIVERY' &&
      value.fulfillmentType !== 'PICKUP') ||
    typeof value.postalCode !== 'string' ||
    typeof value.street !== 'string' ||
    typeof value.addressNumber !== 'string' ||
    typeof value.complement !== 'string' ||
    typeof value.neighborhood !== 'string' ||
    typeof value.city !== 'string' ||
    typeof value.state !== 'string'
  ) {
    return false
  }

  // Endereço é exigido pela API somente para pedidos com entrega.
  return (
    value.fulfillmentType === 'PICKUP' ||
    (/^[0-9]{5}-?[0-9]{3}$/.test(value.postalCode) &&
      value.postalCode.length <= 9 &&
      value.street.trim().length > 0 &&
      value.street.length <= 150 &&
      value.addressNumber.trim().length > 0 &&
      value.addressNumber.length <= 20 &&
      value.complement.length <= 100 &&
      value.neighborhood.trim().length > 0 &&
      value.neighborhood.length <= 100 &&
      value.city.trim().length > 0 &&
      value.city.length <= 100 &&
      /^[A-Z]{2}$/.test(value.state))
  )
}

function emptyCart(): CartState {
  return { items: [], paymentMethod: 'pix' }
}

function readStoredCart(): InitialCartState {
  let cart = emptyCart()
  let cartStorageError: string | null = null
  let guestStorageError: string | null = null

  try {
    const serialized = window.localStorage.getItem(CART_STORAGE_KEY)
    if (serialized !== null) {
      let parsed: unknown
      try {
        parsed = JSON.parse(serialized)
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error
        console.error(
          'Os dados salvos da sacola não são um JSON válido.',
          error,
        )
        cartStorageError =
          'Os dados salvos da sacola estão inválidos. Ao alterar a sacola, eles serão substituídos por dados válidos.'
      }

      if (isValidStoredCart(parsed)) {
        cart = { items: parsed.items, paymentMethod: parsed.paymentMethod }
      } else if (parsed !== undefined) {
        console.error(
          'Os dados salvos da sacola não correspondem ao formato atual.',
        )
        cartStorageError =
          'Os dados salvos da sacola estão inválidos ou desatualizados. Ao alterar a sacola, eles serão substituídos por dados válidos.'
      }
    }
  } catch (error) {
    console.error('Falha ao acessar a sacola salva no navegador.', error)
    cartStorageError =
      'Não foi possível acessar a sacola salva neste navegador. Ela ficará vazia até que o armazenamento possa ser acessado.'
  }

  let guestInfo: GuestCheckoutInfo | null = null
  try {
    const storedGuest = window.localStorage.getItem(GUEST_CHECKOUT_STORAGE_KEY)
    if (storedGuest !== null) {
      let parsedGuest: unknown = undefined
      try {
        parsedGuest = JSON.parse(storedGuest)
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error
        console.error(
          'Os dados temporários do checkout não são um JSON válido.',
          error,
        )
        window.localStorage.removeItem(GUEST_CHECKOUT_STORAGE_KEY)
        guestStorageError = GUEST_STORAGE_ERROR_MESSAGE
      }

      if (isRecord(parsedGuest)) {
        if (
          parsedGuest.version === GUEST_CHECKOUT_STORAGE_VERSION &&
          typeof parsedGuest.expiresAt === 'number' &&
          parsedGuest.expiresAt > Date.now() &&
          isValidGuestInfo(parsedGuest.guestInfo)
        ) {
          guestInfo = parsedGuest.guestInfo
        } else {
          if (
            parsedGuest.version !== GUEST_CHECKOUT_STORAGE_VERSION ||
            typeof parsedGuest.expiresAt !== 'number' ||
            !isValidGuestInfo(parsedGuest.guestInfo)
          ) {
            console.error(
              'Os dados temporários do checkout estão inválidos ou desatualizados.',
            )
            guestStorageError = GUEST_STORAGE_ERROR_MESSAGE
          }
          window.localStorage.removeItem(GUEST_CHECKOUT_STORAGE_KEY)
        }
      } else if (parsedGuest !== undefined) {
        console.error(
          'Os dados temporários do checkout estão em formato inválido.',
        )
        window.localStorage.removeItem(GUEST_CHECKOUT_STORAGE_KEY)
        guestStorageError = GUEST_STORAGE_ERROR_MESSAGE
      }
    }
  } catch (error) {
    console.error('Falha ao carregar os dados temporários do checkout.', error)
    guestStorageError =
      'Não foi possível acessar os dados de entrega salvos neste navegador.'
  }

  return {
    cart,
    guestInfo,
    cartStorageError,
    guestStorageError,
  }
}

interface CartProviderProps {
  children: ReactNode
}

export function CartProvider({ children }: CartProviderProps) {
  const [initialState] = useState(readStoredCart)
  const [cart, setCart] = useState(initialState.cart)
  const [guestInfo, setGuestInfo] = useState(initialState.guestInfo)
  const [cartStorageError, setCartStorageError] = useState(
    initialState.cartStorageError,
  )
  const [guestStorageError, setGuestStorageError] = useState(
    initialState.guestStorageError,
  )
  const cartRef = useRef(cart)

  const saveCart = useCallback((nextCart: CartState) => {
    cartRef.current = nextCart
    setCart(nextCart)
    const storedCart: StoredCart = {
      ...nextCart,
      version: CART_STORAGE_VERSION,
    }

    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(storedCart))
      setCartStorageError(null)
    } catch (error) {
      console.error('Falha ao salvar a sacola no navegador.', error)
      setCartStorageError(STORAGE_ERROR_MESSAGE)
    }
  }, [])

  const addItem = useCallback(
    (product: ProductModalProduct, selectedOption: string | null) => {
      if (!product.saleEnabled) return

      const currentCart = cartRef.current
      const existingItem = currentCart.items.find(
        (item) =>
          item.product.id === product.id &&
          item.selectedOption === selectedOption,
      )
      const items = existingItem
        ? currentCart.items.map((item) =>
            item.product.id === product.id &&
            item.selectedOption === selectedOption
              ? { ...item, quantity: item.quantity + 1 }
              : item,
          )
        : [...currentCart.items, { product, selectedOption, quantity: 1 }]

      saveCart({ ...currentCart, items })
    },
    [saveCart],
  )

  const changeQuantity = useCallback(
    (productId: string, selectedOption: string | null, change: number) => {
      const currentCart = cartRef.current
      saveCart({
        ...currentCart,
        items: currentCart.items.map((item) =>
          item.product.id === productId &&
          item.selectedOption === selectedOption
            ? {
                ...item,
                quantity: Math.max(1, item.quantity + change),
              }
            : item,
        ),
      })
    },
    [saveCart],
  )

  const removeItem = useCallback(
    (productId: string, selectedOption: string | null) => {
      const currentCart = cartRef.current
      saveCart({
        ...currentCart,
        items: currentCart.items.filter(
          (item) =>
            item.product.id !== productId ||
            item.selectedOption !== selectedOption,
        ),
      })
    },
    [saveCart],
  )

  const updatePaymentMethod = useCallback(
    (paymentMethod: PaymentMethod) => {
      saveCart({ ...cartRef.current, paymentMethod })
    },
    [saveCart],
  )

  const saveGuestInfo = useCallback((nextGuestInfo: GuestCheckoutInfo) => {
    const storedGuest: StoredGuestCheckout = {
      version: GUEST_CHECKOUT_STORAGE_VERSION,
      expiresAt: Date.now() + GUEST_CHECKOUT_TTL_MS,
      guestInfo: nextGuestInfo,
    }

    try {
      window.localStorage.setItem(
        GUEST_CHECKOUT_STORAGE_KEY,
        JSON.stringify(storedGuest),
      )
      setGuestInfo(nextGuestInfo)
      setGuestStorageError(null)
      return true
    } catch (error) {
      console.error('Falha ao salvar os dados temporários do checkout.', error)
      setGuestStorageError(GUEST_STORAGE_ERROR_MESSAGE)
      return false
    }
  }, [])

  const completeCheckout = useCallback(() => {
    try {
      window.localStorage.removeItem(CART_STORAGE_KEY)
      setCartStorageError(null)
    } catch (error) {
      console.error('Falha ao remover a sacola salva após o pedido.', error)
      setCartStorageError(
        'O pedido foi enviado, mas não foi possível limpar a sacola salva neste navegador.',
      )
    }
    try {
      window.localStorage.removeItem(GUEST_CHECKOUT_STORAGE_KEY)
      setGuestStorageError(null)
    } catch (error) {
      console.error(
        'Falha ao remover os dados do checkout após o pedido.',
        error,
      )
      setGuestStorageError(
        'O pedido foi enviado, mas não foi possível limpar os dados salvos neste navegador.',
      )
    }
    cartRef.current = emptyCart()
    setCart(emptyCart())
    setGuestInfo(null)
  }, [])

  const cartCount = cart.items.reduce((total, item) => total + item.quantity, 0)
  const storageError = cartStorageError ?? guestStorageError
  const value = useMemo(
    () => ({
      ...cart,
      guestInfo,
      cartCount,
      storageError,
      addItem,
      changeQuantity,
      removeItem,
      updatePaymentMethod,
      saveGuestInfo,
      completeCheckout,
    }),
    [
      cart,
      guestInfo,
      cartCount,
      storageError,
      addItem,
      changeQuantity,
      removeItem,
      updatePaymentMethod,
      saveGuestInfo,
      completeCheckout,
    ],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
