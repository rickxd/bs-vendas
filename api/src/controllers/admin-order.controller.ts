import type { NextFunction, Request, Response } from 'express'
import {
  adminOrderHistoryQuerySchema,
  adminOrderIdSchema,
  adminOrderListQuerySchema,
  updateAdminOrderStatusSchema,
} from '../schemas/admin-order.schema.js'
import {
  getAdminOrder,
  getAdminOrderHistory,
  getAdminOrderSummary,
  listAdminOrders,
  updateAdminOrderStatus,
} from '../services/admin-order.service.js'
import { AppError } from '../utils/app-error.js'

function getAdminId(req: Request) {
  if (!req.admin) {
    throw new AppError(401, 'Autenticação administrativa necessária.')
  }

  return req.admin.id
}

export async function getAdminOrderSummaryController(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    res.set('Cache-Control', 'no-store').json(await getAdminOrderSummary())
  } catch (error) {
    next(error)
  }
}

export async function listAdminOrdersController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const validation = adminOrderListQuerySchema.safeParse(req.query)

    if (!validation.success) {
      res.status(400).json({
        message: 'Filtros de pedidos inválidos.',
        errors: validation.error.flatten().fieldErrors,
      })
      return
    }

    res
      .set('Cache-Control', 'no-store')
      .json(await listAdminOrders(validation.data))
  } catch (error) {
    next(error)
  }
}

export async function getAdminOrderController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const validation = adminOrderIdSchema.safeParse(req.params)

    if (!validation.success) {
      res.status(400).json({
        message: 'ID do pedido inválido.',
        errors: validation.error.flatten().fieldErrors,
      })
      return
    }

    res
      .set('Cache-Control', 'no-store')
      .json(await getAdminOrder(validation.data.id))
  } catch (error) {
    next(error)
  }
}

export async function getAdminOrderHistoryController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const idValidation = adminOrderIdSchema.safeParse(req.params)
    const queryValidation =
      adminOrderHistoryQuerySchema.safeParse(req.query)

    if (!idValidation.success || !queryValidation.success) {
      res.status(400).json({
        message: 'Parâmetros do histórico inválidos.',
        errors: {
          ...(idValidation.success
            ? {}
            : idValidation.error.flatten().fieldErrors),
          ...(queryValidation.success
            ? {}
            : queryValidation.error.flatten().fieldErrors),
        },
      })
      return
    }

    res
      .set('Cache-Control', 'no-store')
      .json(
        await getAdminOrderHistory(
          idValidation.data.id,
          queryValidation.data,
        ),
      )
  } catch (error) {
    next(error)
  }
}

export async function updateAdminOrderStatusController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const idValidation = adminOrderIdSchema.safeParse(req.params)
    const bodyValidation = updateAdminOrderStatusSchema.safeParse(req.body)

    if (!idValidation.success || !bodyValidation.success) {
      res.status(400).json({
        message: 'Dados para atualizar o pedido inválidos.',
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

    res
      .set('Cache-Control', 'no-store')
      .json(
        await updateAdminOrderStatus(
          idValidation.data.id,
          getAdminId(req),
          bodyValidation.data,
        ),
      )
  } catch (error) {
    next(error)
  }
}
