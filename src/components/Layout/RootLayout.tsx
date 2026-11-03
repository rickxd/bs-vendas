import { Outlet, useNavigate } from 'react-router-dom'
import { useCart } from '../Features/Cart/useCart'
import { Header } from '../shared/Header'

export function RootLayout() {
  const { cartCount, storageError } = useCart()
  const navigate = useNavigate()

  return (
    <>
      <Header cartCount={cartCount} onCartOpen={() => navigate('/carrinho')} />
      {storageError && (
        <p className="cart-storage-error" role="alert">
          {storageError}
        </p>
      )}
      <Outlet />
    </>
  )
}
