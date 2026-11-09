import { z } from 'zod'

export const createCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'O nome da categoria é obrigatório.')
    .max(100, 'O nome deve ter no máximo 100 caracteres.'),

  description: z.string().trim().optional(),
})

export const categoryIdSchema = z.object({
  id: z.uuid('O ID da categoria deve ser um UUID válido.'),
})

export const updateCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'O nome da categoria é obrigatório.')
    .max(100, 'O nome deve ter no máximo 100 caracteres.'),

  description: z.string().trim().optional(),
})

export type CreateCategoryInput = z.infer<typeof createCategorySchema>
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>
