import { z } from 'zod'

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
})

export const productionBatchIdSchema = z.object({
  id: z.uuid('O ID do lote deve ser um UUID válido.'),
})

export const productionUnitIdSchema = z.object({
  id: z.uuid('O ID da unidade deve ser um UUID válido.'),
})

export const productionBatchListQuerySchema = paginationSchema.extend({
  status: z.enum(['OPEN', 'CLOSED']).optional(),
  productId: z.uuid().optional(),
  selectedOption: z.string().trim().min(1).max(50).optional(),
})

export const productionBatchDetailQuerySchema = paginationSchema

export const productionUnitHistoryQuerySchema = paginationSchema

export const updateProductionUnitStatusSchema = z.object({
  status: z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED']),
  reason: z.string().trim().min(1).max(500).optional(),
})

export const updateProductionUnitAllocationSchema = z.object({
  orderItemId: z.uuid().nullable(),
  reason: z.string().trim().min(1).max(500).optional(),
})

export type ProductionBatchListQuery = z.infer<
  typeof productionBatchListQuerySchema
>
export type ProductionBatchDetailQuery = z.infer<
  typeof productionBatchDetailQuerySchema
>
export type ProductionUnitHistoryQuery = z.infer<
  typeof productionUnitHistoryQuerySchema
>
export type UpdateProductionUnitStatusInput = z.infer<
  typeof updateProductionUnitStatusSchema
>
export type UpdateProductionUnitAllocationInput = z.infer<
  typeof updateProductionUnitAllocationSchema
>
