import type { NextFunction, Request, Response } from 'express'
import {
  productionBatchDetailQuerySchema,
  productionBatchIdSchema,
  productionBatchListQuerySchema,
  productionUnitIdSchema,
  productionUnitHistoryQuerySchema,
  updateProductionUnitAllocationSchema,
  updateProductionUnitStatusSchema,
} from '../schemas/production-batch.schema.js'
import {
  closeProductionBatch,
  getProductionBatch,
  getProductionSummary,
  getProductionUnitHistory,
  listProductionBatches,
  updateProductionUnitAllocation,
  updateProductionUnitStatus,
} from '../services/production-batch.service.js'
import { AppError } from '../utils/app-error.js'

function getAdminId(req: Request) {
  if (!req.admin) {
    throw new AppError(401, 'Autenticação administrativa necessária.')
  }

  return req.admin.id
}

export async function getProductionSummaryController(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const summary = await getProductionSummary()
    res.set('Cache-Control', 'no-store').json(summary)
  } catch (error) {
    next(error)
  }
}

export async function listProductionBatchesController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const validation = productionBatchListQuerySchema.safeParse(req.query)

    if (!validation.success) {
      res.status(400).json({
        message: 'Filtros de lote inválidos.',
        errors: validation.error.flatten().fieldErrors,
      })
      return
    }

    const result = await listProductionBatches(validation.data)
    res.set('Cache-Control', 'no-store').json(result)
  } catch (error) {
    next(error)
  }
}

export async function getProductionBatchController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const idValidation = productionBatchIdSchema.safeParse(req.params)
    const queryValidation =
      productionBatchDetailQuerySchema.safeParse(req.query)

    if (!idValidation.success || !queryValidation.success) {
      res.status(400).json({
        message: 'Parâmetros do lote inválidos.',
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

    const result = await getProductionBatch(
      idValidation.data.id,
      queryValidation.data.page,
      queryValidation.data.pageSize,
    )
    res.set('Cache-Control', 'no-store').json(result)
  } catch (error) {
    next(error)
  }
}

export async function getProductionUnitHistoryController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const idValidation = productionUnitIdSchema.safeParse(req.params)
    const queryValidation =
      productionUnitHistoryQuerySchema.safeParse(req.query)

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

    const result = await getProductionUnitHistory(
      idValidation.data.id,
      queryValidation.data.page,
      queryValidation.data.pageSize,
    )
    res.set('Cache-Control', 'no-store').json(result)
  } catch (error) {
    next(error)
  }
}

export async function updateProductionUnitStatusController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const idValidation = productionUnitIdSchema.safeParse(req.params)
    const bodyValidation = updateProductionUnitStatusSchema.safeParse(req.body)

    if (!idValidation.success || !bodyValidation.success) {
      res.status(400).json({
        message: 'Dados para atualizar o status inválidos.',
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

    const unit = await updateProductionUnitStatus(
      idValidation.data.id,
      getAdminId(req),
      bodyValidation.data,
    )
    res.set('Cache-Control', 'no-store').json(unit)
  } catch (error) {
    next(error)
  }
}

export async function updateProductionUnitAllocationController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const idValidation = productionUnitIdSchema.safeParse(req.params)
    const bodyValidation =
      updateProductionUnitAllocationSchema.safeParse(req.body)

    if (!idValidation.success || !bodyValidation.success) {
      res.status(400).json({
        message: 'Dados para atualizar a reserva inválidos.',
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

    const unit = await updateProductionUnitAllocation(
      idValidation.data.id,
      getAdminId(req),
      bodyValidation.data,
    )
    res.set('Cache-Control', 'no-store').json(unit)
  } catch (error) {
    next(error)
  }
}

export async function closeProductionBatchController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const validation = productionBatchIdSchema.safeParse(req.params)

    if (!validation.success) {
      res.status(400).json({
        message: 'ID do lote inválido.',
        errors: validation.error.flatten().fieldErrors,
      })
      return
    }

    const batch = await closeProductionBatch(validation.data.id)
    res.set('Cache-Control', 'no-store').json(batch)
  } catch (error) {
    next(error)
  }
}
