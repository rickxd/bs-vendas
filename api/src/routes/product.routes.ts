import { Router } from 'express'

import {
  getProductById,
  getProducts,
  patchProductDisable,
  postProduct,
} from '../controllers/product.controller.js'
import { putProduct } from '../controllers/product.controller.js'
import { requireAdminAuth } from '../middlewares/admin-auth.js'

const productRoutes = Router()

productRoutes.get('/', getProducts)
productRoutes.get('/:id', getProductById)

productRoutes.post('/', requireAdminAuth, postProduct)
productRoutes.put('/:id', requireAdminAuth, putProduct)
productRoutes.patch('/:id/disable', requireAdminAuth, patchProductDisable)

export default productRoutes
