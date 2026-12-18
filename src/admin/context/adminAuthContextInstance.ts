import { createContext } from 'react'
import type { AdminUser } from '../services/admin-auth.service'

export type AdminAuthStatus =
  | 'idle'
  | 'loading'
  | 'authenticated'
  | 'unauthenticated'
  | 'error'

export interface AdminAuthContextValue {
  admin: AdminUser | null
  status: AdminAuthStatus
  error: string | null
  checkSession: () => Promise<boolean>
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

export const AdminAuthContext =
  createContext<AdminAuthContextValue | null>(null)
