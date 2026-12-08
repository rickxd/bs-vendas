import type { NextFunction, Request, Response } from 'express'
import { shippingQuoteSchema } from '../schemas/order.schema.js'
import { calculateShippingQuote } from '../services/shipping.service.js'

export async function calculateShippingQuoteController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const data = shippingQuoteSchema.parse(req.body)

    const quotes = await calculateShippingQuote(data)

    res.set('Cache-Control', 'no-store').json(quotes)
  } catch (error) {
    next(error)
  }
}
