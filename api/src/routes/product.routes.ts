import { Router } from 'express'

import {
  getProductById,
  getProducts,
  postProduct,
} from '../controllers/product.controller.js'

const productRoutes = Router()

productRoutes.get('/', getProducts)
productRoutes.get('/:id', getProductById)
productRoutes.post('/', postProduct)

export default productRoutes
