import { Router } from 'express'
import {
  closeProductionBatchController,
  getProductionBatchController,
  getProductionSummaryController,
  getProductionUnitHistoryController,
  listProductionBatchesController,
  updateProductionUnitAllocationController,
  updateProductionUnitStatusController,
} from '../controllers/production-batch.controller.js'
import { requireAdminAuth } from '../middlewares/admin-auth.js'

const productionBatchRoutes = Router()

productionBatchRoutes.use(requireAdminAuth)

productionBatchRoutes.get('/summary', getProductionSummaryController)
productionBatchRoutes.get('/batches', listProductionBatchesController)
productionBatchRoutes.get('/batches/:id', getProductionBatchController)
productionBatchRoutes.post(
  '/batches/:id/close',
  closeProductionBatchController,
)
productionBatchRoutes.get(
  '/units/:id/history',
  getProductionUnitHistoryController,
)
productionBatchRoutes.patch(
  '/units/:id/status',
  updateProductionUnitStatusController,
)
productionBatchRoutes.patch(
  '/units/:id/allocation',
  updateProductionUnitAllocationController,
)

export default productionBatchRoutes
