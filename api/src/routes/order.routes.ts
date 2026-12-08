import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import {
  createOrderController,
  getCustomerOrderController,
  getOrderPaymentStatusController,
  listCustomerOrdersController,
  processCardPaymentController,
} from '../controllers/order.controller.js'
import { calculateShippingQuoteController } from '../controllers/shipping.controller.js'
import {
  optionalCustomerAuth,
  requireCustomerAuth,
} from '../middlewares/customer-auth.js'

const shippingQuoteLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Muitas solicitações de cotação. Aguarde alguns minutos.',
  },
})

const orderRoutes = Router()

const cardPaymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Muitas tentativas de pagamento. Aguarde alguns minutos.',
  },
})

orderRoutes.post(
  '/shipping/quote',
  shippingQuoteLimiter,
  calculateShippingQuoteController,
)

orderRoutes.get('/mine', requireCustomerAuth, listCustomerOrdersController)
orderRoutes.get('/mine/:id', requireCustomerAuth, getCustomerOrderController)
orderRoutes.post(
  '/:id/payment/card',
  optionalCustomerAuth,
  cardPaymentLimiter,
  processCardPaymentController,
)
orderRoutes.get(
  '/:id/status',
  optionalCustomerAuth,
  getOrderPaymentStatusController,
)
orderRoutes.post('/', optionalCustomerAuth, createOrderController)

export default orderRoutes
