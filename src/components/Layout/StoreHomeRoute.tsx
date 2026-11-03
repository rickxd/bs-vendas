import { useCart } from '../Features/Cart/useCart'
import Home from '../page'

export function StoreHomeRoute() {
  const { addItem } = useCart()

  return <Home onAddToCart={addItem} />
}
