import { Router } from 'express'
import {
  getCategories,
  getCategoryById,
  patchCategoryDisable,
  postCategory,
  putCategory,
} from '../controllers/category.controller.js'
import { requireAdminAuth } from '../middlewares/admin-auth.js'

const categoryRoutes = Router()

// categoryRoutes.get('/', (_req, res) => {
//   res.json({ message: 'Rota de categorias funcionando!' })
// })

categoryRoutes.get('/', getCategories)
categoryRoutes.get('/:id', getCategoryById)

categoryRoutes.post('/', requireAdminAuth, postCategory)
categoryRoutes.put('/:id', requireAdminAuth, putCategory)
categoryRoutes.patch('/:id/disable', requireAdminAuth, patchCategoryDisable)

export default categoryRoutes
