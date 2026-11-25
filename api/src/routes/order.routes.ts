import { Router } from 'express'
import {
  createOrderController,
  getOrderPaymentStatusController,
} from '../controllers/order.controller.js'

const orderRoutes = Router()

orderRoutes.get('/:id/status', getOrderPaymentStatusController)
orderRoutes.post('/', createOrderController)

export default orderRoutes
