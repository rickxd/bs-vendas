import { z } from 'zod'

const emailSchema = z.string().trim().email().max(255).toLowerCase()

export const registerCustomerSchema = z.object({
  name: z.string().trim().min(2).max(150),
  email: emailSchema,
  phone: z.string().trim().min(10).max(20),
  password: z.string().min(8).max(128),
})

export const loginCustomerSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
})

export type RegisterCustomerInput = z.infer<typeof registerCustomerSchema>
export type LoginCustomerInput = z.infer<typeof loginCustomerSchema>
