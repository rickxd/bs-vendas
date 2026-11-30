import type { RequestHandler } from 'express'
import { getCustomerForSession } from '../services/auth.service.js'
import { AppError } from '../utils/app-error.js'

export const CUSTOMER_SESSION_COOKIE = 'bs_customer_session'

export function getAuthenticatedCustomer(req: Express.Request) {
  if (!req.customer)
    throw new AppError(401, 'Entre na sua conta para continuar.')
  return req.customer
}

export function getCustomerSessionToken(cookieHeader: string | undefined) {
  const cookie = cookieHeader
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${CUSTOMER_SESSION_COOKIE}=`))

  return cookie?.slice(CUSTOMER_SESSION_COOKIE.length + 1) || null
}

export const optionalCustomerAuth: RequestHandler = async (req, _res, next) => {
  const token = getCustomerSessionToken(req.headers.cookie)

  if (!token) {
    next()
    return
  }

  const customer = await getCustomerForSession(token)
  if (!customer) throw new AppError(401, 'Sua sessão expirou. Entre novamente.')

  req.customer = customer
  next()
}

export const requireCustomerAuth: RequestHandler = async (req, _res, next) => {
  const token = getCustomerSessionToken(req.headers.cookie)
  if (!token) throw new AppError(401, 'Entre na sua conta para continuar.')

  const customer = await getCustomerForSession(token)
  if (!customer) throw new AppError(401, 'Sua sessão expirou. Entre novamente.')

  req.customer = customer
  next()
}
