import type { AuthenticatedAdmin } from '../services/admin-auth.service.js'
declare global {
  namespace Express {
    interface Request {
      customer?: {
        id: string
        name: string
        email: string
        phone: string
      }
      admin?: AuthenticatedAdmin
    }
  }
}

export {}
