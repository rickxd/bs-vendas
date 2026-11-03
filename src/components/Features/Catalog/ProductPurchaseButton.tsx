import { Clock3, ShoppingBag } from 'lucide-react'

interface ProductPurchaseButtonProps {
  saleEnabled: boolean
  onPurchase?: () => void
}

export function ProductPurchaseButton({
  saleEnabled,
  onPurchase,
}: ProductPurchaseButtonProps) {
  const canPurchase = saleEnabled && onPurchase !== undefined

  return (
    <button
      type="button"
      className={`product-purchase-button${canPurchase ? ' is-available' : ''}`}
      disabled={!canPurchase}
      aria-disabled={!canPurchase}
      onClick={onPurchase}
    >
      {canPurchase ? <ShoppingBag size={18} /> : <Clock3 size={18} />}
      {canPurchase
        ? 'ADICIONAR À SACOLA'
        : saleEnabled
          ? 'COMPRA INDISPONÍVEL'
          : 'PRÉ-VENDA AINDA NÃO ABERTA'}
    </button>
  )
}
