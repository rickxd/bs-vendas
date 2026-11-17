import { apiFetch } from './api'

export interface ApiCategory {
  id: string
  name: string
  description: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export function getCategories() {
  return apiFetch<ApiCategory[]>('/categories')
}
