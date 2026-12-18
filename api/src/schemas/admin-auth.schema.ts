import { z } from 'zod'

const emailSchema = z.string().trim().email().max(255).toLowerCase()

export const loginAdminSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
})

export type LoginAdminInput = z.infer<typeof loginAdminSchema>
