import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import {
  getCurrentAdminController,
  loginAdminController,
  logoutAdminController,
} from '../controllers/admin-auth.controller.js'
import { requireAdminAuth } from '../middlewares/admin-auth.js'

const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Muitas tentativas de login. Aguarde alguns minutos.',
  },
})

const adminAuthRoutes = Router()

adminAuthRoutes.post('/login', adminLoginLimiter, loginAdminController)
adminAuthRoutes.post('/logout', logoutAdminController)
adminAuthRoutes.get('/me', requireAdminAuth, getCurrentAdminController)

export default adminAuthRoutes
