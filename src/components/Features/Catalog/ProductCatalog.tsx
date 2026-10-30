import {
  ProductCard,
  type ProductCardProduct,
} from '@/components/Features/Catalog/ProductCard'

interface ProductCatalogProps {
  products: ProductCardProduct[]
  onProductSelect?: (product: ProductCardProduct) => void
  embedded?: boolean
  disclaimer?: string
}

export function ProductCatalog({
  products,
  onProductSelect,
  embedded = false,
  disclaimer,
}: ProductCatalogProps) {
  const productGrid = (
    <>
      <div className="product-grid">
        {products.map((product, index) => (
          <ProductCard
            key={product.id}
            product={product}
            position={index + 1}
            total={products.length}
            onSelect={
              onProductSelect ? () => onProductSelect(product) : undefined
            }
          />
        ))}
      </div>
      {disclaimer && <p className="disclaimer">{disclaimer}</p>}
    </>
  )

  if (embedded) return productGrid

  return (
    <section id="produto" className="collection section-pad">
      <div className="container">
        <div className="section-heading">
          <div>
            <span className="section-index">
              <i /> NOSSA COLEÇÃO
            </span>
            <h2>ESCOLHA SUA CAMISA</h2>
          </div>
          <div className="section-side">
            <p>
              Conheça nossos modelos e encontre aquele que combina com você.
            </p>
          </div>
        </div>
        {productGrid}
      </div>
    </section>
  )
}
