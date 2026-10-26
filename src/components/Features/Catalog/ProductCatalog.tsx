import { ProductCard } from '@/components/Features/Catalog/ProductCard'

interface Product {
  id: string
  name: string
  price: number
  image: string
  imageAlt: string
}

interface ProductCatalogProps {
  products: Product[]
}

export function ProductCatalog({ products }: ProductCatalogProps) {
  return (
    <section id="produto" className="px-5 py-16 sm:px-8 sm:py-20 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10">
          <p className="text-primary mb-2 text-sm font-bold tracking-widest uppercase">
            Nossa coleção
          </p>

          <h2 className="text-3xl font-black tracking-tight sm:text-4xl">
            Escolha sua camisa
          </h2>

          <p className="text-muted-foreground mt-3 max-w-xl">
            Conheça nossos modelos e encontre aquele que combina com você.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              name={product.name}
              price={product.price}
              image={product.image}
              imageAlt={product.imageAlt}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
