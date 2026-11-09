import { Router } from 'express'
import {
  getCategories,
  getCategoryById,
  postCategory,
  putCategory,
} from '../controllers/category.controller.js'

const categoryRoutes = Router()

// categoryRoutes.get('/', (_req, res) => {
//   res.json({ message: 'Rota de categorias funcionando!' })
// })

categoryRoutes.get('/', getCategories)
categoryRoutes.get('/:id', getCategoryById)
categoryRoutes.post('/', postCategory)
categoryRoutes.put('/:id', putCategory)

export default categoryRoutes
