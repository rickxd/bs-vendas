import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { ProductModalProduct } from '../Catalog/ProductModal'
import type { CartItem, PaymentMethod } from './cartTypes'
import { CartContext } from './cartContextInstance'

const CART_STORAGE_KEY = 'bs-vendas:cart:v1'
const CART_STORAGE_VERSION = 1
const STORAGE_ERROR_MESSAGE =
  'Não foi possível salvar a sacola neste navegador. Os itens continuam disponíveis nesta sessão.'

interface CartState {
  items: CartItem[]
  paymentMethod: PaymentMethod
}

interface StoredCart extends CartState {
  version: number
}

interface InitialCartState {
  cart: CartState
  storageError: string | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isValidProduct(value: unknown): value is ProductModalProduct {
  if (!isRecord(value) || !isRecord(value.prices)) return false

  return (
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.image === 'string' &&
    typeof value.description === 'string' &&
    typeof value.saleEnabled === 'boolean' &&
    typeof value.prices.pix === 'number' &&
    Number.isFinite(value.prices.pix) &&
    value.prices.pix >= 0 &&
    typeof value.prices.creditCard === 'number' &&
    Number.isFinite(value.prices.creditCard) &&
    value.prices.creditCard >= 0
  )
}

function isValidCartItem(value: unknown): value is CartItem {
  return (
    isRecord(value) &&
    isValidProduct(value.product) &&
    typeof value.size === 'string' &&
    value.size.length > 0 &&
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

function emptyCart(): CartState {
  return { items: [], paymentMethod: 'pix' }
}

function invalidStorageState(message: string): InitialCartState {
  return {
    cart: emptyCart(),
    storageError: message,
  }
}

function readStoredCart(): InitialCartState {
  let serialized: string | null

  try {
    serialized = window.localStorage.getItem(CART_STORAGE_KEY)
  } catch (error) {
    console.error('Falha ao acessar a sacola salva no navegador.', error)
    return invalidStorageState(
      'Não foi possível acessar a sacola salva neste navegador. Ela ficará vazia até que o armazenamento possa ser acessado.',
    )
  }

  if (serialized === null) {
    return { cart: emptyCart(), storageError: null }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(serialized)
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error

    console.error('Os dados salvos da sacola não são um JSON válido.', error)
    return invalidStorageState(
      'Os dados salvos da sacola estão inválidos. Ao alterar a sacola, eles serão substituídos por dados válidos.',
    )
  }

  if (!isValidStoredCart(parsed)) {
    console.error('Os dados salvos da sacola não correspondem ao formato atual.')
    return invalidStorageState(
      'Os dados salvos da sacola estão inválidos ou desatualizados. Ao alterar a sacola, eles serão substituídos por dados válidos.',
    )
  }

  return {
    cart: { items: parsed.items, paymentMethod: parsed.paymentMethod },
    storageError: null,
  }
}

interface CartProviderProps {
  children: ReactNode
}

export function CartProvider({ children }: CartProviderProps) {
  const [initialState] = useState(readStoredCart)
  const [cart, setCart] = useState(initialState.cart)
  const [storageError, setStorageError] = useState(initialState.storageError)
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
      setStorageError(null)
    } catch (error) {
      console.error('Falha ao salvar a sacola no navegador.', error)
      setStorageError(STORAGE_ERROR_MESSAGE)
    }
  }, [])

  const addItem = useCallback(
    (product: ProductModalProduct, size: string) => {
      if (!product.saleEnabled) return

      const currentCart = cartRef.current
      const existingItem = currentCart.items.find(
        (item) => item.product.id === product.id && item.size === size,
      )
      const items = existingItem
        ? currentCart.items.map((item) =>
            item.product.id === product.id && item.size === size
              ? { ...item, quantity: item.quantity + 1 }
              : item,
          )
        : [...currentCart.items, { product, size, quantity: 1 }]

      saveCart({ ...currentCart, items })
    },
    [saveCart],
  )

  const changeQuantity = useCallback(
    (productId: string, size: string, change: number) => {
      const currentCart = cartRef.current
      saveCart({
        ...currentCart,
        items: currentCart.items.map((item) =>
          item.product.id === productId && item.size === size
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
    (productId: string, size: string) => {
      const currentCart = cartRef.current
      saveCart({
        ...currentCart,
        items: currentCart.items.filter(
          (item) => item.product.id !== productId || item.size !== size,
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

  const cartCount = cart.items.reduce((total, item) => total + item.quantity, 0)
  const value = useMemo(
    () => ({
      ...cart,
      cartCount,
      storageError,
      addItem,
      changeQuantity,
      removeItem,
      updatePaymentMethod,
    }),
    [
      cart,
      cartCount,
      storageError,
      addItem,
      changeQuantity,
      removeItem,
      updatePaymentMethod,
    ],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
