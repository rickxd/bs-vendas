import { z } from 'zod'

export const createProductSchema = z
  .object({
    categoryId: z.uuid('O ID da categoria deve ser um UUID válido.'),

    name: z
      .string()
      .trim()
      .min(1, 'O nome do produto é obrigatório.')
      .max(150, 'O nome deve ter no máximo 150 caracteres.'),

    description: z
      .string()
      .trim()
      .min(1, 'A descrição do produto é obrigatória.'),

    pricePix: z.number().positive().max(99999999.99).optional(),

    priceCreditCard: z.number().positive().max(99999999.99).optional(),

    weightInGrams: z
      .number()
      .int('O peso deve ser informado em gramas inteiras.')
      .positive('O peso deve ser maior que zero.')
      .nullable()
      .optional(),

    imageUrl: z.url('A URL da imagem deve ser válida.').nullable().optional(),

    options: z.array(z.string().trim().min(1).max(50)).default([]),

    isAvailable: z.boolean().optional(),
  })
  .refine(
    (data) => data.pricePix !== undefined || data.priceCreditCard !== undefined,
    {
      message: 'Informe pelo menos um preço: Pix ou cartão.',
      path: ['pricePix'],
    },
  )

export const updateProductSchema = z
  .object({
    categoryId: z.uuid('O ID da categoria deve ser um UUID válido.'),

    name: z
      .string()
      .trim()
      .min(1, 'O nome do produto é obrigatório.')
      .max(150, 'O nome deve ter no máximo 150 caracteres.'),

    description: z
      .string()
      .trim()
      .min(1, 'A descrição do produto é obrigatória.'),

    pricePix: z.number().positive().max(99999999.99).optional(),

    priceCreditCard: z.number().positive().max(99999999.99).optional(),

    weightInGrams: z
      .number()
      .int('O peso deve ser informado em gramas inteiras.')
      .positive('O peso deve ser maior que zero.')
      .nullable()
      .optional(),

    imageUrl: z.url('A URL da imagem deve ser válida.').nullable(),

    options: z.array(z.string().trim().min(1).max(50)).default([]),

    isAvailable: z.boolean().optional(),
  })
  .refine(
    (data) => data.pricePix !== undefined || data.priceCreditCard !== undefined,
    {
      message: 'Informe pelo menos um preço: Pix ou cartão.',
      path: ['pricePix'],
    },
  )

export type CreateProductInput = z.infer<typeof createProductSchema>
export type UpdateProductInput = z.infer<typeof updateProductSchema>
