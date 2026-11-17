import model1 from '../../../assets/model1.jpeg'
import model2 from '../../../assets/model2.jpeg'
import mugPlaceholder from '../../../assets/mug-placeholder.svg'
import type { ProductModalProduct } from './ProductModal'

export type CatalogCategory = string

export interface CatalogProduct extends ProductModalProduct {
  category: CatalogCategory
  name: string
  price: number
  imageAlt: string
  collectionLabel: string
  subtitle: string
  availabilityLabel: string
  isAvailable: boolean
  priceLabel: string
  paymentLabel: string
  actionLabel: string
  options: string[]
  eyebrow?: string
  selectionLabel: string
  showSizeGuide: boolean
}

export const shirtSizeRows: [string, string, string][] = [
  ['P', '67', '54,5'],
  ['M', '71,5', '56,5'],
  ['G', '72,5', '59'],
  ['GG', '75,5', '61,5'],
  ['EXG', '79,5', '64,5'],
  ['EXGG', '84,5', '67,5'],
]

export const shirtSizes = shirtSizeRows.map(([size]) => size)

export const catalogProducts: CatalogProduct[] = [
  {
    id: '1910',
    category: 'camisas',
    title: 'ALVINEGRO 1910',
    name: 'ALVINEGRO 1910',
    image: model1,
    imageAlt: 'Camiseta Alvinegro 1910: frente e costas',
    prices: { pix: 80, creditCard: 90 },
    price: 80,
    saleEnabled: true,
    description:
      'Tradição e atitude em cada detalhe. Uma leitura marcante do preto e branco na modelagem Elite.',
    collectionLabel: '01 / COLEÇÃO ALVINEGRO',
    subtitle: 'MODELO ELITE · P AO EXGG',
    availabilityLabel: 'DISPONÍVEL',
    priceLabel: 'PREÇO DE LANÇAMENTO',
    paymentLabel: 'À VISTA NO PIX',
    actionLabel: 'VER DETALHES',
    options: shirtSizes,
    selectionLabel: 'SELECIONE O TAMANHO',
    showSizeGuide: true,
    isAvailable: true,
  },
  {
    id: 'listrada',
    category: 'camisas',
    title: 'ALVINEGRO LISTRADA',
    name: 'ALVINEGRO LISTRADA',
    image: model2,
    imageAlt: 'Camiseta Alvinegro Listrada: frente e costas',
    prices: { pix: 80, creditCard: 90 },
    price: 80,
    saleEnabled: false,
    description:
      'O contraste clássico das listras e a paixão que não se explica, feita para vestir a sua identidade.',
    collectionLabel: '02 / COLEÇÃO ALVINEGRO',
    subtitle: 'MODELO ELITE · P AO EXGG',
    availabilityLabel: 'PRÉ-VENDA EM BREVE',
    priceLabel: 'PREÇO DE LANÇAMENTO',
    paymentLabel: 'À VISTA NO PIX',
    actionLabel: 'VER DETALHES',
    options: shirtSizes,
    selectionLabel: 'SELECIONE O TAMANHO',
    showSizeGuide: true,
    isAvailable: true,
  },
  {
    id: 'mock-caneca-alvinegra',
    category: 'canecas',
    title: 'CANECA ALVINEGRA',
    name: 'CANECA ALVINEGRA',
    image: mugPlaceholder,
    imageAlt: 'Ilustração demonstrativa de uma caneca Alvinegra',
    prices: { pix: 39.9, creditCard: 44.9 },
    price: 39.9,
    saleEnabled: true,
    description:
      'Produto de demonstração para a categoria Canecas. Descrição, disponibilidade e preços serão substituídos pelos dados do backend.',
    collectionLabel: 'DEMONSTRAÇÃO · CANECAS',
    subtitle: 'PRODUTO E VALORES ILUSTRATIVOS',
    availabilityLabel: 'DEMO',
    priceLabel: 'PREÇO ILUSTRATIVO',
    paymentLabel: 'DADO TEMPORÁRIO',
    actionLabel: 'VER DETALHES',
    options: ['ÚNICO'],
    eyebrow: 'DEMONSTRAÇÃO · VALORES ILUSTRATIVOS',
    selectionLabel: 'SELECIONE A VARIAÇÃO',
    showSizeGuide: false,
    isAvailable: true,
  },
  {
    id: 'mock-caneca-bryan',
    category: 'canecas',
    title: 'CANECA BRYAN SPORTS',
    name: 'CANECA BRYAN SPORTS',
    image: mugPlaceholder,
    imageAlt: 'Ilustração demonstrativa de uma caneca Bryan Sports',
    prices: { pix: 39.9, creditCard: 44.9 },
    price: 39.9,
    saleEnabled: true,
    description:
      'Produto de demonstração para a categoria Canecas. Descrição, disponibilidade e preços serão substituídos pelos dados do backend.',
    collectionLabel: 'DEMONSTRAÇÃO · CANECAS',
    subtitle: 'PRODUTO E VALORES ILUSTRATIVOS',
    availabilityLabel: 'DEMO',
    priceLabel: 'PREÇO ILUSTRATIVO',
    paymentLabel: 'DADO TEMPORÁRIO',
    actionLabel: 'VER DETALHES',
    options: ['ÚNICO'],
    eyebrow: 'DEMONSTRAÇÃO · VALORES ILUSTRATIVOS',
    selectionLabel: 'SELECIONE A VARIAÇÃO',
    showSizeGuide: false,
    isAvailable: true,
  },
]
