import type { NextFunction, Request, Response } from 'express'
import { categoryIdSchema } from '../schemas/category.schema.js'
import { createOrderSchema } from '../schemas/order.schema.js'
import { getAuthenticatedCustomer } from '../middlewares/customer-auth.js'
import {
  createOrder,
  getCustomerOrder,
  getOrderPaymentStatus,
  listCustomerOrders,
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

    const order = await createOrder(data, req.customer)

    res.status(201).json(order)
  } catch (error) {
    next(error)
  }
}

export async function listCustomerOrdersController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const customer = getAuthenticatedCustomer(req)
    const orders = await listCustomerOrders(customer.id)
    res.set('Cache-Control', 'no-store').json(orders)
  } catch (error) {
    next(error)
  }
}

export async function getCustomerOrderController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const customer = getAuthenticatedCustomer(req)
    const validation = categoryIdSchema.safeParse(req.params)

    if (!validation.success) {
      res.status(400).json({
        message: 'ID do pedido inválido.',
        errors: validation.error.flatten().fieldErrors,
      })
      return
    }

    const order = await getCustomerOrder(customer.id, validation.data.id)
    res.set('Cache-Control', 'no-store').json(order)
  } catch (error) {
    next(error)
  }
}
