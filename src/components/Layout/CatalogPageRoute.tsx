import { getCategories, type ApiCategory } from '@/services/category.service'
import { getProducts } from '@/services/product.service'
import { Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useCart } from '../Features/Cart/useCart'
import { type CatalogProduct } from '../Features/Catalog/catalogProducts'
import { adaptProducts } from '../Features/Catalog/productAdapter'
import { ProductCatalog } from '../Features/Catalog/ProductCatalog'
import { ProductModal } from '../Features/Catalog/ProductModal'
import { SectionHeading } from '../shared/SectionHeading'

type CategoryFilter = string
type ProductSort = 'featured' | 'name-asc' | 'price-asc' | 'price-desc'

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
  const [categories, setCategories] = useState<ApiCategory[]>([])
  const [products, setProducts] = useState<CatalogProduct[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadProducts() {
      try {
        setIsLoading(true)
        setError(null)

        const [productResponse, categoryResponse] = await Promise.all([
          getProducts(),
          getCategories(),
        ])

        const adaptedProducts = adaptProducts(productResponse)

        setProducts(adaptedProducts)
        setCategories(categoryResponse)
      } catch (error) {
        console.error('Erro ao carregar produtos:', error)
        setError('Não foi possível carregar os produtos.')
      } finally {
        setIsLoading(false)
      }
    }

    loadProducts()
  }, [])

  const visibleProducts = useMemo(() => {
    const query = normalizeSearch(search.trim())
    const filtered = products.filter((product) => {
      const matchesCategory =
        category === 'todas' || product.category === category
      const matchesSearch =
        query.length === 0 ||
        normalizeSearch(`${product.name} ${product.description}`).includes(
          query,
        )

      return matchesCategory && matchesSearch
    })

    const compareAvailability = (
      first: CatalogProduct,
      second: CatalogProduct,
    ) => Number(second.isAvailable) - Number(first.isAvailable)

    switch (sort) {
      case 'name-asc':
        return filtered.sort(
          (first, second) =>
            compareAvailability(first, second) ||
            first.name.localeCompare(second.name, 'pt-BR'),
        )

      case 'price-asc':
        return filtered.sort(
          (first, second) =>
            compareAvailability(first, second) || first.price - second.price,
        )

      case 'price-desc':
        return filtered.sort(
          (first, second) =>
            compareAvailability(first, second) || second.price - first.price,
        )

      default:
        return filtered.sort(compareAvailability)
    }
  }, [products, category, search, sort])

  const categoryFilters = useMemo(() => {
    const activeCategories = categories.filter((item) =>
      products.some(
        (product) => product.category === normalizeSearch(item.name),
      ),
    )

    return [
      { value: 'todas', label: 'TODOS' },
      ...activeCategories.map((item) => ({
        value: normalizeSearch(item.name),
        label: item.name.toUpperCase(),
      })),
    ]
  }, [categories, products])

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

        {isLoading ? (
          <div className="catalog-empty" role="status">
            <h2>CARREGANDO PRODUTOS...</h2>
            <p>Aguarde enquanto buscamos nosso catálogo.</p>
          </div>
        ) : error ? (
          <div className="catalog-empty" role="alert">
            <h2>OPS! ALGO DEU ERRADO</h2>
            <p>{error}</p>
            <button type="button" onClick={() => window.location.reload()}>
              TENTAR NOVAMENTE
            </button>
          </div>
        ) : visibleProducts.length > 0 ? (
          <ProductCatalog
            embedded
            products={visibleProducts}
            onProductSelect={(product) => {
              const selected = products.find((item) => item.id === product.id)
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
