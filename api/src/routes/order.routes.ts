import { Router } from 'express'
import { createOrderController } from '../controllers/order.controller.js'

const orderRoutes = Router()

orderRoutes.post('/', createOrderController)

export default orderRoutes
