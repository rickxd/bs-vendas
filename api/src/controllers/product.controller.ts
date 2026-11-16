import type { NextFunction, Request, Response } from 'express'

import {
  createProduct,
  disableProduct,
  findProductById,
  updateProduct,
} from '../services/product.service.js'

import { categoryIdSchema } from '../schemas/category.schema.js'
import {
  createProductSchema,
  updateProductSchema,
} from '../schemas/product.schema.js'
import { findActiveProducts } from '../services/product.service.js'

export async function getProducts(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const products = await findActiveProducts()
    res.json(products)
  } catch (error) {
    next(error)
  }
}

export async function getProductById(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const validation = categoryIdSchema.safeParse(req.params)

    if (!validation.success) {
      res.status(400).json({
        message: 'ID do produto inválido.',
        errors: validation.error.flatten().fieldErrors,
      })
      return
    }

    const product = await findProductById(validation.data.id)

    res.json(product)
  } catch (error) {
    next(error)
  }
}

export async function postProduct(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const validation = createProductSchema.safeParse(req.body)

    if (!validation.success) {
      res.status(400).json({
        message: 'Dados do produto inválidos.',
        errors: validation.error.flatten().fieldErrors,
      })
      return
    }

    const product = await createProduct(validation.data)

    res.status(201).json(product)
  } catch (error) {
    next(error)
  }
}

export async function putProduct(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const idValidation = categoryIdSchema.safeParse(req.params)

    if (!idValidation.success) {
      res.status(400).json({
        message: 'ID do produto inválido.',
        errors: idValidation.error.flatten().fieldErrors,
      })
      return
    }

    const validation = updateProductSchema.safeParse(req.body)

    if (!validation.success) {
      res.status(400).json({
        message: 'Dados do produto inválidos.',
        errors: validation.error.flatten().fieldErrors,
      })
      return
    }

    const product = await updateProduct(idValidation.data.id, validation.data)

    res.json(product)
  } catch (error) {
    next(error)
  }
}

export async function patchProductDisable(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const validation = categoryIdSchema.safeParse(req.params)

    if (!validation.success) {
      res.status(400).json({
        message: 'ID do produto inválido.',
        errors: validation.error.flatten().fieldErrors,
      })
      return
    }

    const product = await disableProduct(validation.data.id)

    res.json(product)
  } catch (error) {
    next(error)
  }
}
