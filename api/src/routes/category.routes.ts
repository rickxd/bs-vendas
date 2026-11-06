import { Router } from 'express'
import { getCategories } from '../controllers/category.controller.js'

const categoryRoutes = Router()

categoryRoutes.get('/', (_req, res) => {
  res.json({ message: 'Rota de categorias funcionando!' })
})

categoryRoutes.get('/', getCategories)

export default categoryRoutes
