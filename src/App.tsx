import { RouterProvider } from 'react-router-dom'
import { CartProvider } from '@/components/Features/Cart/CartContext'
import { router } from './router'
import './App.css'

function App() {
  return (
    <CartProvider>
      <RouterProvider router={router} />
    </CartProvider>
  )
}

export default App
