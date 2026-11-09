import type { NextFunction, Request, Response } from 'express'
import { createCategorySchema } from '../schemas/category.schema.js'
import {
  createCategory,
  findAllCategories,
} from '../services/category.service.js'

export async function getCategories(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const categories = await findAllCategories()
    res.json(categories)
  } catch (error) {
    next(error)
  }
}

export async function postCategory(req: Request, res: Response): Promise<void> {
  const validation = createCategorySchema.safeParse(req.body)

  if (!validation.success) {
    res.status(400).json({
      message: 'Dados inválidos.',
      errors: validation.error.flatten().fieldErrors,
    })
    return
  }

  const category = await createCategory(validation.data)

  res.status(201).json(category)
}
