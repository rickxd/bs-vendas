import type { NextFunction, Request, Response } from 'express'
import { createOrderSchema } from '../schemas/order.schema.js'
import { createOrder } from '../services/order.service.js'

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
