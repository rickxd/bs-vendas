import { Minus, Plus, Trash2 } from 'lucide-react'
import { formatCurrency } from '../../../utils/currency'
import { getUnitPrice, type CartItem, type PaymentMethod } from './cartTypes'

interface CartItemsTableProps {
  items: CartItem[]
  paymentMethod: PaymentMethod
  onQuantityChange: (
    productId: string,
    selectedOption: string | null,
    change: number,
  ) => void
  onRemove: (productId: string, selectedOption: string | null) => void
}

export function CartItemsTable({
  items,
  paymentMethod,
  onQuantityChange,
  onRemove,
}: CartItemsTableProps) {
  return (
    <div className="cart-table-wrap">
      <table className="cart-table">
        <thead>
          <tr>
            <th scope="col">PRODUTO</th>
            <th scope="col">TAMANHO</th>
            <th scope="col">QUANTIDADE</th>
            <th scope="col">VALOR UNITÁRIO</th>
            <th scope="col">SUBTOTAL</th>
            <th scope="col">
              <span className="visually-hidden">Remover</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const unitPrice = getUnitPrice(item, paymentMethod)

            return (
              <tr key={`${item.product.id}-${item.selectedOption}`}>
                <td data-label="PRODUTO">
                  <div className="cart-product">
                    <img src={item.product.image} alt="" />
                    <strong>{item.product.title}</strong>
                  </div>
                </td>
                <td data-label="TAMANHO">{item.selectedOption}</td>
                <td data-label="QUANTIDADE">
                  <div className="cart-quantity">
                    <button
                      type="button"
                      onClick={() =>
                        onQuantityChange(
                          item.product.id,
                          item.selectedOption,
                          -1,
                        )
                      }
                      disabled={item.quantity <= 1}
                      aria-label={`Diminuir quantidade de ${item.product.title}, tamanho ${item.selectedOption}`}
                    >
                      <Minus size={14} />
                    </button>
                    <span>{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() =>
                        onQuantityChange(
                          item.product.id,
                          item.selectedOption,
                          1,
                        )
                      }
                      aria-label={`Aumentar quantidade de ${item.product.title}, tamanho ${item.selectedOption}`}
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </td>
                <td data-label="VALOR UNITÁRIO">{formatCurrency(unitPrice)}</td>
                <td data-label="SUBTOTAL">
                  <strong>{formatCurrency(unitPrice * item.quantity)}</strong>
                </td>
                <td className="cart-remove-cell">
                  <button
                    type="button"
                    className="cart-remove"
                    onClick={() =>
                      onRemove(item.product.id, item.selectedOption)
                    }
                    aria-label={`Remover ${item.product.title}, tamanho ${item.selectedOption}, da sacola`}
                  >
                    <Trash2 size={17} />
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
