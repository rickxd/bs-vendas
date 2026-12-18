import { z } from 'zod'

const customerSchema = z.object({
  customerName: z.string().trim().min(1).max(150),
  customerEmail: z.string().trim().email().max(255),
  customerPhone: z.string().trim().min(1).max(20),
})

export const orderItemSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().positive(),
  selectedOption: z.string().trim().min(1).max(50).nullable().optional(),
})

export const shippingQuoteSchema = z.object({
  zipCode: z
    .string()
    .trim()
    .regex(/^\d{5}-?\d{3}$/, 'CEP inválido.'),

  paymentMethod: z.enum(['PIX', 'CREDIT_CARD']),
  items: z.array(orderItemSchema).min(1),
})

export type ShippingQuoteInput = z.infer<typeof shippingQuoteSchema>

const selectedShippingQuoteSchema = z.object({
  serviceCode: z
    .string()
    .trim()
    .regex(/^\d{5}$/, 'Código de serviço inválido.'),
  price: z
    .string()
    .regex(/^\d+(?:\.\d{1,2})?$/)
    .refine((price) => Number(price) > 0),
})

const deliverySchema = z.object({
  zipCode: z
    .string()
    .trim()
    .regex(/^\d{5}-?\d{3}$/, 'CEP inválido.'),
  street: z.string().trim().min(1).max(150),
  number: z.string().trim().min(1).max(20),
  complement: z.string().trim().max(100).nullable().optional(),
  neighborhood: z.string().trim().min(1).max(100),
  city: z.string().trim().min(1).max(100),
  state: z.string().trim().length(2),
})

export const createOrderSchema = z
  .object({
    ...customerSchema.shape,

    fulfillmentType: z.enum(['DELIVERY', 'PICKUP']),
    paymentMethod: z.enum(['PIX', 'CREDIT_CARD']),

    items: z.array(orderItemSchema).min(1),

    delivery: deliverySchema.nullable().optional(),
    shippingQuote: selectedShippingQuoteSchema.nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.fulfillmentType === 'DELIVERY' && !data.delivery) {
      ctx.addIssue({
        code: 'custom',
        path: ['delivery'],
        message: 'O endereço de entrega é obrigatório.',
      })
    }

    if (data.fulfillmentType === 'DELIVERY' && !data.shippingQuote) {
      ctx.addIssue({
        code: 'custom',
        path: ['shippingQuote'],
        message: 'Selecione uma opção de frete.',
      })
    }

    if (data.fulfillmentType === 'PICKUP' && data.delivery) {
      ctx.addIssue({
        code: 'custom',
        path: ['delivery'],
        message: 'O endereço não deve ser informado para retirada.',
      })
    }

    if (data.fulfillmentType === 'PICKUP' && data.shippingQuote) {
      ctx.addIssue({
        code: 'custom',
        path: ['shippingQuote'],
        message: 'O frete não deve ser informado para retirada.',
      })
    }
  })

export type CreateOrderInput = z.infer<typeof createOrderSchema>
