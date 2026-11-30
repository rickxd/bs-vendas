declare global {
  namespace Express {
    interface Request {
      customer?: {
        id: string
        name: string
        email: string
        phone: string
      }
    }
  }
}

export {}
