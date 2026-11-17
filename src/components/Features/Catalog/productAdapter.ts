import model1 from '@/assets/model1.jpeg'
import mugPlaceholder from '@/assets/mug-placeholder.svg'
import type { ApiProduct } from '@/services/product.service'
import { getEffectivePrice } from '../Cart/cartTypes'
import type { CatalogProduct } from './catalogProducts'

function normalizeCategory(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLocaleLowerCase('pt-BR')
}

function parsePrice(value: string | number | null): number | null {
  if (value === null) return null

  const price = Number(value)

  if (!Number.isFinite(price) || price <= 0) {
    throw new Error('A API retornou um preço inválido.')
  }

  return price
}

export function adaptProduct(product: ApiProduct): CatalogProduct {
  const category = normalizeCategory(product.category.name)
  const options = product.options ?? []

  const isMug = category.includes('caneca')
  const isShirt = category.includes('camisa')

  const prices = {
    pix: parsePrice(product.pricePix),
    creditCard: parsePrice(product.priceCreditCard),
  }

  const image = product.imageUrl || (isMug ? mugPlaceholder : model1)

  return {
    id: product.id,
    title: product.name,
    name: product.name,
    description: product.description,

    category,
    prices,
    price: getEffectivePrice(prices, 'pix'),

    image,
    imageAlt: `Imagem de ${product.name}`,

    saleEnabled: product.isActive && product.isAvailable,
    options,

    collectionLabel: category.toUpperCase(),
    subtitle: options.length > 0 ? `OPÇÕES: ${options.join(' · ')}` : 'PRODUTO',

    isAvailable: product.isAvailable,
    availabilityLabel: product.isAvailable ? 'DISPONÍVEL' : 'INDISPONÍVEL',

    priceLabel: 'PREÇO',
    paymentLabel: prices.pix !== null ? 'À VISTA NO PIX' : 'PREÇO NO CARTÃO',

    actionLabel: 'VER DETALHES',

    selectionLabel: isShirt ? 'SELECIONE O TAMANHO' : 'SELECIONE A OPÇÃO',

    showSizeGuide: isShirt && options.length > 0,
  }
}

export function adaptProducts(products: ApiProduct[]): CatalogProduct[] {
  return products.map(adaptProduct)
}
