import { ArrowUpRight, X } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { formatCurrency } from '../../../utils/currency'
import { getEffectivePrice } from '../Cart/cartTypes'
import { ProductPurchaseButton } from './ProductPurchaseButton'
import mugPlaceholder from '../../../assets/mug-placeholder.svg'

export interface ProductModalProduct {
  id: string
  title: string
  image: string
  description: string
  prices: {
    pix: number | null
    creditCard: number | null
  }
  saleEnabled: boolean
  isAvailable: boolean
}

interface ProductModalProps {
  product: ProductModalProduct
  sizes: string[]
  eyebrow?: string
  selectionLabel?: string
  showSizeGuide?: boolean
  onClose: () => void
  onPurchase?: (selectedOption: string | null) => void
}

export function ProductModal({
  product,
  sizes,
  eyebrow = 'EDIÇÃO DE ESTREIA',
  selectionLabel = 'SELECIONE O TAMANHO',
  showSizeGuide = true,
  onClose,
  onPurchase,
}: ProductModalProps) {
  const hasOptions = sizes.length > 0

  const titleId = useId()
  const [selectedSize, setSelectedSize] = useState<string | null>(() =>
    sizes.includes('M') ? 'M' : (sizes[0] ?? null),
  )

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
          <img
            src={product.image}
            alt={product.title}
            onError={(event) => {
              event.currentTarget.onerror = null
              event.currentTarget.src = mugPlaceholder
            }}
          />
        </div>
        <div className="modal-copy">
          <span className="section-index">
            <i /> {eyebrow}
          </span>
          <h2 id={titleId}>{product.title}</h2>
          <p>{product.description}</p>
          {product.isAvailable && (
            <div
              className="modal-prices"
              aria-label="Preços por forma de pagamento"
            >
              <div className="modal-price-option">
                <span>À VISTA NO PIX</span>
                <strong>
                  {formatCurrency(getEffectivePrice(product.prices, 'pix'))}
                </strong>
              </div>

              <div className="modal-price-option">
                <span>NO CARTÃO DE CRÉDITO</span>
                <strong>
                  {formatCurrency(
                    getEffectivePrice(product.prices, 'creditCard'),
                  )}
                </strong>
              </div>
            </div>
          )}
          {hasOptions && (
            <>
              <span className="modal-label">{selectionLabel}</span>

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
            </>
          )}
          {hasOptions && showSizeGuide && (
            <a className="size-link" href="#medidas" onClick={onClose}>
              VER GUIA DE TAMANHOS <ArrowUpRight size={15} />
            </a>
          )}
          <ProductPurchaseButton
            saleEnabled={product.saleEnabled}
            onPurchase={
              onPurchase
                ? () => onPurchase(hasOptions ? selectedSize : null)
                : undefined
            }
          />
          <small>Nesta prévia, nenhum pagamento é solicitado.</small>
        </div>
      </section>
    </div>
  )
}
