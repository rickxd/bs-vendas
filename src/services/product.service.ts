import { apiFetch } from './api'

export interface ApiProductCategory {
  id: string
  name: string
  description: string | null
  isActive: boolean
}

export interface ApiProduct {
  id: string
  categoryId: string
  name: string
  description: string
  pricePix: string | number | null
  priceCreditCard: string | number | null
  imageUrl: string | null
  options: string[]
  isActive: boolean
  isAvailable: boolean
  category: ApiProductCategory
  createdAt: string
  updatedAt: string
}

export function getProducts() {
  return apiFetch<ApiProduct[]>('/products')
}
