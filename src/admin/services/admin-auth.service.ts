import { apiFetch } from '@/services/api'

export interface AdminUser {
  id: string
  name: string
  email: string
  permissions: string[]
}

interface AdminResponse {
  admin: AdminUser
}

export function loginAdmin(email: string, password: string) {
  return apiFetch<AdminResponse>('/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
  })
}

export function getCurrentAdmin() {
  return apiFetch<AdminResponse>('/admin/auth/me')
}

export function logoutAdmin() {
  return apiFetch<void>('/admin/auth/logout', { method: 'POST' })
}
