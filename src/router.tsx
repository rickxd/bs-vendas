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
import { AdminGuard } from './admin/components/AdminGuard'
import { AdminLoginPage } from './admin/pages/AdminLoginPage'
import { ProductionBatchPage } from './admin/pages/ProductionBatchPage'
import { ProductionPage } from './admin/pages/ProductionPage'
import { AdminOrdersPage } from './admin/pages/AdminOrdersPage'
import { AdminOrderPage } from './admin/pages/AdminOrderPage'

export const router = createBrowserRouter([
  {
    path: '/admin/login',
    element: <AdminLoginPage />,
  },
  {
    path: '/admin',
    element: <AdminGuard />,
    children: [
      {
        index: true,
        element: <ProductionPage />,
      },
      {
        path: 'producao',
        element: <ProductionPage />,
      },
      {
        path: 'producao/:batchId',
        element: <ProductionBatchPage />,
      },
      {
        path: 'pedidos',
        element: <AdminOrdersPage />,
      },
      {
        path: 'pedidos/:orderId',
        element: <AdminOrderPage />,
      },
    ],
  },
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
