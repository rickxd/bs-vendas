import { RouterProvider } from 'react-router-dom'
import { CartProvider } from '@/components/Features/Cart/CartContext'
import { AuthProvider } from '@/components/Features/Account/AuthContext'
import { AdminAuthProvider } from '@/admin/context/AdminAuthContext'
import { router } from './router'
import './App.css'
import './admin/styles/admin.css'

function App() {
  return (
    <CartProvider>
      <AuthProvider>
        <AdminAuthProvider>
          <RouterProvider router={router} />
        </AdminAuthProvider>
      </AuthProvider>
    </CartProvider>
  )
}

export default App
