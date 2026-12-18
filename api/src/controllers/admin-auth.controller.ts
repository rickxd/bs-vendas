import type { RequestHandler } from 'express'
import { loginAdminSchema } from '../schemas/admin-auth.schema.js'
import {
  adminSessionTtlMs,
  deleteAdminSession,
  loginAdmin,
} from '../services/admin-auth.service.js'
import {
  ADMIN_SESSION_COOKIE,
  getAdminSessionToken,
} from '../middlewares/admin-auth.js'
import { AppError } from '../utils/app-error.js'

function setAdminSessionCookie(
  res: Parameters<RequestHandler>[1],
  token: string,
) {
  res.cookie(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: adminSessionTtlMs,
  })
}

export const loginAdminController: RequestHandler = async (req, res) => {
  const input = loginAdminSchema.parse(req.body)
  const result = await loginAdmin(input)

  setAdminSessionCookie(res, result.token)

  res.set('Cache-Control', 'no-store').json({
    admin: result.admin,
  })
}

export const getCurrentAdminController: RequestHandler = (req, res) => {
  if (!req.admin) {
    throw new AppError(401, 'Autenticação administrativa necessária.')
  }

  res.set('Cache-Control', 'no-store').json({
    admin: req.admin,
  })
}

export const logoutAdminController: RequestHandler = async (req, res) => {
  const token = getAdminSessionToken(req.headers.cookie)

  if (token) {
    await deleteAdminSession(token)
  }

  res.clearCookie(ADMIN_SESSION_COOKIE, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  })

  res.status(204).end()
}
