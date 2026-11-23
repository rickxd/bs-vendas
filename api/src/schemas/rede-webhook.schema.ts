import { z } from 'zod'

export const redePixWebhookSchema = z.object({
  companyNumber: z.string(),
  events: z.array(z.string()).min(1),
  data: z.object({
    id: z.string(),
  }),
})

export type RedePixWebhookInput = z.infer<typeof redePixWebhookSchema>
