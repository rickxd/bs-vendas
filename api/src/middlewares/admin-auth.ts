import type { RequestHandler } from 'express'
import { getAdminForSession } from '../services/admin-auth.service.js'
import { AppError } from '../utils/app-error.js'

export const ADMIN_SESSION_COOKIE = 'bs_admin_session'

export function getAdminSessionToken(cookieHeader: string | undefined) {
  const cookie = cookieHeader
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${ADMIN_SESSION_COOKIE}=`))

  return cookie?.slice(ADMIN_SESSION_COOKIE.length + 1) || null
}

export const requireAdminAuth: RequestHandler = async (req, _res, next) => {
  const token = getAdminSessionToken(req.headers.cookie)

  if (!token) {
    throw new AppError(401, 'Autenticação administrativa necessária.')
  }

  const admin = await getAdminForSession(token)

  if (!admin) {
    throw new AppError(
      401,
      'Sua sessão administrativa expirou. Entre novamente.',
    )
  }

  req.admin = admin
  next()
}
