import type { RequestHandler } from 'express'
import {
  loginCustomerSchema,
  registerCustomerSchema,
} from '../schemas/auth.schema.js'
import {
  customerSessionTtlMs,
  deleteCustomerSession,
  loginCustomer,
  registerCustomer,
} from '../services/auth.service.js'
import {
  CUSTOMER_SESSION_COOKIE,
  getCustomerSessionToken,
} from '../middlewares/customer-auth.js'
import { AppError } from '../utils/app-error.js'

function setSessionCookie(res: Parameters<RequestHandler>[1], token: string) {
  res.cookie(CUSTOMER_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: customerSessionTtlMs,
  })
}

export const registerCustomerController: RequestHandler = async (req, res) => {
  const input = registerCustomerSchema.parse(req.body)
  const result = await registerCustomer(input)
  setSessionCookie(res, result.token)
  res.status(201).json({ customer: result.customer })
}

export const loginCustomerController: RequestHandler = async (req, res) => {
  const input = loginCustomerSchema.parse(req.body)
  const result = await loginCustomer(input)
  setSessionCookie(res, result.token)
  res.json({ customer: result.customer })
}

export const getCurrentCustomerController: RequestHandler = (req, res) => {
  if (!req.customer)
    throw new AppError(401, 'Entre na sua conta para continuar.')
  res.set('Cache-Control', 'no-store').json({ customer: req.customer })
}

export const logoutCustomerController: RequestHandler = async (req, res) => {
  const token = getCustomerSessionToken(req.headers.cookie)
  if (token) await deleteCustomerSession(token)

  res.clearCookie(CUSTOMER_SESSION_COOKIE, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  })
  res.status(204).end()
}
