import { Router } from 'express'
import {
  getAdminOrderController,
  getAdminOrderHistoryController,
  getAdminOrderSummaryController,
  listAdminOrdersController,
  updateAdminOrderStatusController,
} from '../controllers/admin-order.controller.js'
import { requireAdminAuth } from '../middlewares/admin-auth.js'

const adminOrderRoutes = Router()

adminOrderRoutes.use(requireAdminAuth)

adminOrderRoutes.get('/summary', getAdminOrderSummaryController)
adminOrderRoutes.get('/', listAdminOrdersController)
adminOrderRoutes.get('/:id/history', getAdminOrderHistoryController)
adminOrderRoutes.get('/:id', getAdminOrderController)
adminOrderRoutes.patch('/:id/status', updateAdminOrderStatusController)

export default adminOrderRoutes
