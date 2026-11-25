import type { NextFunction, Request, Response } from 'express'
import { categoryIdSchema } from '../schemas/category.schema.js'
import { createOrderSchema } from '../schemas/order.schema.js'
import {
  createOrder,
  getOrderPaymentStatus,
} from '../services/order.service.js'

export async function getOrderPaymentStatusController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const validation = categoryIdSchema.safeParse(req.params)

    if (!validation.success) {
      res.status(400).json({
        message: 'ID do pedido inválido.',
        errors: validation.error.flatten().fieldErrors,
      })
      return
    }

    const orderStatus = await getOrderPaymentStatus(validation.data.id)

    res.set('Cache-Control', 'no-store').json(orderStatus)
  } catch (error) {
    next(error)
  }
}

export async function createOrderController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const data = createOrderSchema.parse(req.body)

    const order = await createOrder(data)

    res.status(201).json(order)
  } catch (error) {
    next(error)
  }
}
