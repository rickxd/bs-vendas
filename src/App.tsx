import { RouterProvider } from 'react-router-dom'
import { CartProvider } from '@/components/Features/Cart/CartContext'
import { AuthProvider } from '@/components/Features/Account/AuthContext'
import { router } from './router'
import './App.css'

function App() {
  return (
    <CartProvider>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </CartProvider>
  )
}

export default App
