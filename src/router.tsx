import { createBrowserRouter } from 'react-router-dom'
import { CartPageRoute } from './components/Features/Cart/CartPageRoute'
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
        path: '/carrinho',
        element: <CartPageRoute />,
      },
    ],
  },
])
