import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { formatCurrency } from '../../../utils/currency'
import mugPlaceholder from '../../../assets/mug-placeholder.svg'

export interface ProductCardProduct {
  id: string
  name: string
  price: number
  image: string
  imageAlt: string
  collectionLabel?: string
  subtitle?: string
  availabilityLabel?: string
  priceLabel?: string
  paymentLabel?: string
  actionLabel?: string
  isAvailable: boolean
}

interface ProductCardProps {
  product: ProductCardProduct
  position: number
  total: number
  onSelect?: () => void
}

export function ProductCard({
  product,
  position,
  total,
  onSelect,
}: ProductCardProps) {
  const [wholePrice, decimalPrice] = formatCurrency(product.price)
    .replace(/^R\$\s*/u, '')
    .split(',')

  return (
    <article className="product-card">
      <div className="product-image">
        <span className="product-number">
          {String(position).padStart(2, '0')} <b>/</b>{' '}
          {String(total).padStart(2, '0')}
        </span>
        {product.availabilityLabel && (
          <span className="product-flag">{product.availabilityLabel}</span>
        )}
        <img
          src={product.image}
          alt={product.imageAlt}
          loading="lazy"
          onError={(event) => {
            event.currentTarget.onerror = null
            event.currentTarget.src = mugPlaceholder
          }}
        />
        {onSelect && (
          <button
            type="button"
            className="image-link"
            onClick={onSelect}
            aria-label={`Ver detalhes de ${product.name}`}
          >
            <ArrowUpRight size={24} />
          </button>
        )}
      </div>
      <div className="product-meta">
        <div>
          {product.collectionLabel && <span>{product.collectionLabel}</span>}
          <h3>{product.name}</h3>
          {product.subtitle && <p>{product.subtitle}</p>}
        </div>
        {product.isAvailable && (
          <div className="product-price">
            {product.priceLabel && <small>{product.priceLabel}</small>}
            <strong>
              R$ {wholePrice}
              <span>,{decimalPrice}</span>
            </strong>
            {product.paymentLabel && (
              <span className="product-payment-label">
                {product.paymentLabel}
              </span>
            )}
          </div>
        )}
      </div>
      <button
        type="button"
        className="product-details"
        onClick={onSelect}
        disabled={!onSelect}
        aria-label={
          onSelect
            ? `${product.actionLabel ?? 'Ver detalhes'} de ${product.name}`
            : `${product.name}: funcionalidade ainda não disponível`
        }
      >
        {product.actionLabel ??
          (onSelect ? 'VER DETALHES' : 'ADICIONAR À SACOLA')}
        <ArrowRight size={19} />
      </button>
    </article>
  )
}
