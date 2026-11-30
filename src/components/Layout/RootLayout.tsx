import { Outlet, useNavigate } from 'react-router-dom'
import { useCart } from '../Features/Cart/useCart'
import { useAuth } from '../Features/Account/useAuth'
import { Header } from '../shared/Header'

export function RootLayout() {
  const { cartCount, storageError } = useCart()
  const { loadError } = useAuth()
  const navigate = useNavigate()

  return (
    <>
      <Header cartCount={cartCount} onCartOpen={() => navigate('/carrinho')} />
      {storageError && (
        <p className="cart-storage-error" role="alert">
          {storageError}
        </p>
      )}
      {loadError && (
        <p className="cart-storage-error" role="alert">
          Não foi possível verificar sua sessão: {loadError}
        </p>
      )}
      <Outlet />
    </>
  )
}
