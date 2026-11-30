import { createBrowserRouter } from 'react-router-dom'
import { CartPageRoute } from './components/Features/Cart/CartPageRoute'
import { AccountPageRoute } from './components/Features/Account/AccountPageRoute'
import {
  OrderConfirmationRoute,
  PaymentPageRoute,
} from './components/Features/Cart/PaymentPageRoute'
import { CatalogPageRoute } from './components/Layout/CatalogPageRoute'
import { RootLayout } from './components/Layout/RootLayout'
import { StoreHomeRoute } from './components/Layout/StoreHomeRoute'

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      {
        path: '/',
        element: <StoreHomeRoute />,
      },
      {
        path: '/catalogo',
        element: <CatalogPageRoute />,
      },
      {
        path: '/carrinho',
        element: <CartPageRoute />,
      },
      {
        path: '/pagamento',
        element: <PaymentPageRoute />,
      },
      {
        path: '/pedido-confirmado',
        element: <OrderConfirmationRoute />,
      },
      {
        path: '/minha-conta',
        element: <AccountPageRoute />,
      },
      {
        path: '/minha-conta/pedidos/:orderId',
        element: <AccountPageRoute />,
      },
    ],
  },
])
