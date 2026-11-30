import { Router } from 'express'
import {
  createOrderController,
  getCustomerOrderController,
  getOrderPaymentStatusController,
  listCustomerOrdersController,
} from '../controllers/order.controller.js'
import {
  optionalCustomerAuth,
  requireCustomerAuth,
} from '../middlewares/customer-auth.js'

const orderRoutes = Router()

orderRoutes.get('/mine', requireCustomerAuth, listCustomerOrdersController)
orderRoutes.get('/mine/:id', requireCustomerAuth, getCustomerOrderController)
orderRoutes.get('/:id/status', getOrderPaymentStatusController)
orderRoutes.post('/', optionalCustomerAuth, createOrderController)

export default orderRoutes
