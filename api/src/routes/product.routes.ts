import { Router } from 'express'

import {
  getProductById,
  getProducts,
  patchProductDisable,
  postProduct,
} from '../controllers/product.controller.js'
import { putProduct } from '../controllers/product.controller.js'

const productRoutes = Router()

productRoutes.get('/', getProducts)
productRoutes.get('/:id', getProductById)
productRoutes.post('/', postProduct)
productRoutes.put('/:id', putProduct)
productRoutes.patch('/:id/disable', patchProductDisable)

export default productRoutes
