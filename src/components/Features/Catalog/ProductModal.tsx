import { useEffect, useId, useState } from 'react'
import { ArrowUpRight, X } from 'lucide-react'
import { formatCurrency } from '../../../utils/currency'
import { ProductPurchaseButton } from './ProductPurchaseButton'

export interface ProductModalProduct {
  id: string
  title: string
  image: string
  description: string
  prices: {
    pix: number
    creditCard: number
  }
  saleEnabled: boolean
}

interface ProductModalProps {
  product: ProductModalProduct
  sizes: string[]
  onClose: () => void
  onPurchase?: (size: string) => void
}

export function ProductModal({
  product,
  sizes,
  onClose,
  onPurchase,
}: ProductModalProps) {
  const titleId = useId()
  const [selectedSize, setSelectedSize] = useState('M')
  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [onClose])

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="product-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <button
          className="modal-close"
          type="button"
          onClick={onClose}
          aria-label="Fechar"
        >
          <X size={23} />
        </button>
        <div className="modal-photo">
          <img src={product.image} alt={product.title} />
        </div>
        <div className="modal-copy">
          <span className="section-index">
            <i /> EDIÇÃO DE ESTREIA
          </span>
          <h2 id={titleId}>{product.title}</h2>
          <p>{product.description}</p>
          <div className="modal-prices" aria-label="Preços por forma de pagamento">
            <div className="modal-price-option">
              <span>À VISTA NO PIX</span>
              <strong>{formatCurrency(product.prices.pix)}</strong>
            </div>
            <div className="modal-price-option">
              <span>NO CARTÃO DE CRÉDITO</span>
              <strong>{formatCurrency(product.prices.creditCard)}</strong>
            </div>
          </div>
          <span className="modal-label">SELECIONE O TAMANHO</span>
          <div className="modal-sizes">
            {sizes.map((size) => (
              <button
                type="button"
                key={size}
                className={selectedSize === size ? 'active' : ''}
                aria-pressed={selectedSize === size}
                onClick={() => setSelectedSize(size)}
              >
                {size}
              </button>
            ))}
          </div>
          <a className="size-link" href="#medidas" onClick={onClose}>
            VER GUIA DE TAMANHOS <ArrowUpRight size={15} />
          </a>
          <ProductPurchaseButton
            saleEnabled={product.saleEnabled}
            onPurchase={
              onPurchase ? () => onPurchase(selectedSize) : undefined
            }
          />
          <small>Nesta prévia, nenhum pagamento é solicitado.</small>
        </div>
      </section>
    </div>
  )
}
