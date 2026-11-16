import { Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useCart } from '../Features/Cart/useCart'
import {
  catalogProducts,
  type CatalogCategory,
  type CatalogProduct,
} from '../Features/Catalog/catalogProducts'
import { ProductCatalog } from '../Features/Catalog/ProductCatalog'
import { ProductModal } from '../Features/Catalog/ProductModal'
import { SectionHeading } from '../shared/SectionHeading'

type CategoryFilter = 'todas' | CatalogCategory
type ProductSort = 'featured' | 'name-asc' | 'price-asc' | 'price-desc'

const categoryFilters: { value: CategoryFilter; label: string }[] = [
  { value: 'todas', label: 'TODOS' },
  { value: 'camisas', label: 'CAMISAS' },
  { value: 'canecas', label: 'CANECAS' },
]

function normalizeSearch(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
}

export function CatalogPageRoute() {
  const { addItem } = useCart()
  const [category, setCategory] = useState<CategoryFilter>('todas')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<ProductSort>('featured')
  const [selectedProduct, setSelectedProduct] = useState<CatalogProduct | null>(
    null,
  )

  const visibleProducts = useMemo(() => {
    const query = normalizeSearch(search.trim())
    const filtered = catalogProducts.filter((product) => {
      const matchesCategory =
        category === 'todas' || product.category === category
      const matchesSearch =
        query.length === 0 ||
        normalizeSearch(`${product.name} ${product.description}`).includes(
          query,
        )

      return matchesCategory && matchesSearch
    })

    switch (sort) {
      case 'name-asc':
        return filtered.sort((first, second) =>
          first.name.localeCompare(second.name, 'pt-BR'),
        )
      case 'price-asc':
        return filtered.sort((first, second) => first.price - second.price)
      case 'price-desc':
        return filtered.sort((first, second) => second.price - first.price)
      default:
        return filtered
    }
  }, [category, search, sort])

  return (
    <main id="catalogo" className="catalog-page section-pad">
      <div className="container" id="catalogo-produtos">
        <SectionHeading
          headingLevel="h1"
          eyebrow="CATÁLOGO BRYAN SPORTS"
          title={
            <>
              PRODUTOS PARA
              <br />
              <span>VESTIR E PRESENTEAR.</span>
            </>
          }
          description="Explore as categorias e encontre seu próximo favorito."
        />

        <div className="catalog-toolbar">
          <div
            className="catalog-categories"
            role="group"
            aria-label="Filtrar por categoria"
          >
            {categoryFilters.map((filter) => (
              <button
                type="button"
                key={filter.value}
                className={category === filter.value ? 'active' : ''}
                aria-pressed={category === filter.value}
                onClick={() => setCategory(filter.value)}
              >
                {filter.label}
              </button>
            ))}
          </div>

          <div className="catalog-controls">
            <label className="catalog-search">
              <Search size={18} aria-hidden="true" />
              <span className="sr-only">Buscar produtos</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar produtos"
              />
            </label>

            <label className="catalog-sort">
              <span>ORDENAR</span>
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value as ProductSort)}
              >
                <option value="featured">Destaques</option>
                <option value="name-asc">Nome: A a Z</option>
                <option value="price-asc">Menor preço</option>
                <option value="price-desc">Maior preço</option>
              </select>
            </label>
          </div>
        </div>

        <p className="catalog-result-count" aria-live="polite">
          {visibleProducts.length}{' '}
          {visibleProducts.length === 1
            ? 'produto encontrado'
            : 'produtos encontrados'}
        </p>

        {visibleProducts.length > 0 ? (
          <ProductCatalog
            embedded
            products={visibleProducts}
            onProductSelect={(product) => {
              const selected = catalogProducts.find(
                (item) => item.id === product.id,
              )
              if (selected) setSelectedProduct(selected)
            }}
            disclaimer={
              visibleProducts.some((product) => product.category === 'canecas')
                ? 'As canecas e seus preços são demonstrativos e temporários. Os dados definitivos serão conectados ao backend.'
                : undefined
            }
          />
        ) : (
          <div className="catalog-empty">
            <h2>NENHUM PRODUTO ENCONTRADO</h2>
            <p>Tente outro termo ou escolha uma categoria diferente.</p>
            <button
              type="button"
              onClick={() => {
                setSearch('')
                setCategory('todas')
              }}
            >
              LIMPAR BUSCA E FILTROS
            </button>
          </div>
        )}
      </div>

      {selectedProduct && (
        <ProductModal
          key={selectedProduct.id}
          product={selectedProduct}
          sizes={selectedProduct.options}
          eyebrow={selectedProduct.eyebrow}
          selectionLabel={selectedProduct.selectionLabel}
          showSizeGuide={selectedProduct.showSizeGuide}
          onClose={() => setSelectedProduct(null)}
          onPurchase={(option) => {
            addItem(selectedProduct, option)
            setSelectedProduct(null)
          }}
        />
      )}
    </main>
  )
}
