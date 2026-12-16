import { z } from 'zod'

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
})

const dateFilterSchema = {
  dateFrom: z
    .iso.date()
    .transform((value) => new Date(`${value}T00:00:00.000Z`))
    .optional(),
  dateTo: z
    .iso.date()
    .transform((value) => new Date(`${value}T23:59:59.999Z`))
    .optional(),
}

export const adminOrderIdSchema = z.object({
  id: z.uuid('O ID do pedido deve ser um UUID válido.'),
})

export const adminOrderListQuerySchema = paginationSchema
  .extend({
    status: z
      .enum([
        'PENDING_PAYMENT',
        'PAID',
        'PROCESSING',
        'COMPLETED',
        'CANCELLED',
      ])
      .optional(),

    fulfillmentType: z.enum(['DELIVERY', 'PICKUP']).optional(),

    paymentStatus: z
      .enum([
        'PENDING',
        'PROCESSING',
        'APPROVED',
        'DECLINED',
        'CANCELLED',
        'EXPIRED',
        'FAILED',
      ])
      .optional(),

    paymentMethod: z.enum(['PIX', 'CREDIT_CARD']).optional(),
    search: z.string().trim().min(1).max(100).optional(),
    ...dateFilterSchema,
  })
  .refine(
    (query) =>
      !query.dateFrom || !query.dateTo || query.dateFrom <= query.dateTo,
    {
      message: 'A data inicial deve ser anterior ou igual à data final.',
      path: ['dateFrom'],
    },
  )

export const updateAdminOrderStatusSchema = z.object({
  status: z.enum(['PROCESSING', 'COMPLETED']),
  reason: z.string().trim().min(1).max(500).optional(),
})

export const adminOrderHistoryQuerySchema = paginationSchema

export type AdminOrderListQuery = z.infer<typeof adminOrderListQuerySchema>
export type AdminOrderHistoryQuery = z.infer<
  typeof adminOrderHistoryQuerySchema
>
export type UpdateAdminOrderStatusInput = z.infer<
  typeof updateAdminOrderStatusSchema
>
