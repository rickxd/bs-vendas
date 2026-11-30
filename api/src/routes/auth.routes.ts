import { Router } from 'express'
import {
  getCurrentCustomerController,
  loginCustomerController,
  logoutCustomerController,
  registerCustomerController,
} from '../controllers/auth.controller.js'
import { requireCustomerAuth } from '../middlewares/customer-auth.js'

const authRoutes = Router()

authRoutes.post('/register', registerCustomerController)
authRoutes.post('/login', loginCustomerController)
authRoutes.post('/logout', logoutCustomerController)
authRoutes.get('/me', requireCustomerAuth, getCurrentCustomerController)

export default authRoutes
