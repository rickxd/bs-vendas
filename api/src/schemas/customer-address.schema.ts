import { z } from 'zod'

export const customerAddressSchema = z.object({
  label: z.string().trim().min(1).max(80),
  zipCode: z
    .string()
    .trim()
    .regex(/^[0-9]{5}-?[0-9]{3}$/),
  street: z.string().trim().min(1).max(150),
  number: z.string().trim().min(1).max(20),
  complement: z.string().trim().max(100).nullable().optional(),
  neighborhood: z.string().trim().min(1).max(100),
  city: z.string().trim().min(1).max(100),
  state: z.string().trim().length(2).toUpperCase(),
  isDefault: z.boolean().optional(),
})

export const updateCustomerAddressSchema = customerAddressSchema.partial()
