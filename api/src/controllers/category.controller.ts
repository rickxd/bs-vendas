import type { NextFunction, Request, Response } from 'express'
import {
  categoryIdSchema,
  createCategorySchema,
  updateCategorySchema,
} from '../schemas/category.schema.js'
import {
  createCategory,
  disableCategory,
  findActiveCategories,
  findCategoryById,
  updateCategory,
} from '../services/category.service.js'

export async function getCategories(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const categories = await findActiveCategories()
    res.json(categories)
  } catch (error) {
    next(error)
  }
}

export async function getCategoryById(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validation = categoryIdSchema.safeParse(req.params)

    if (!validation.success) {
      res.status(400).json({
        message: 'ID inválido.',
        errors: validation.error.flatten().fieldErrors,
      })
      return
    }

    const category = await findCategoryById(validation.data.id)

    res.json(category)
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

export async function putCategory(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const idValidation = categoryIdSchema.safeParse(req.params)
    const bodyValidation = updateCategorySchema.safeParse(req.body)

    if (!idValidation.success || !bodyValidation.success) {
      res.status(400).json({
        message: 'Dados inválidos.',
        errors: {
          ...(idValidation.success
            ? {}
            : idValidation.error.flatten().fieldErrors),
          ...(bodyValidation.success
            ? {}
            : bodyValidation.error.flatten().fieldErrors),
        },
      })
      return
    }

    const category = await updateCategory(
      idValidation.data.id,
      bodyValidation.data,
    )

    res.json(category)
  } catch (error) {
    next(error)
  }
}

export async function patchCategoryDisable(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validation = categoryIdSchema.safeParse(req.params)

    if (!validation.success) {
      res.status(400).json({
        message: 'ID inválido.',
        errors: validation.error.flatten().fieldErrors,
      })
      return
    }

    const category = await disableCategory(validation.data.id)

    res.json(category)
  } catch (error) {
    next(error)
  }
}
