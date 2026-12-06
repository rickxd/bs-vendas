import { z } from 'zod'

function passesLuhn(cardNumber: string): boolean {
  let sum = 0
  let doubleDigit = false

  for (let i = cardNumber.length - 1; i >= 0; i--) {
    let digit = Number(cardNumber[i])

    if (doubleDigit) {
      digit *= 2

      if (digit > 9) {
        digit -= 9
      }
    }

    sum += digit
    doubleDigit = !doubleDigit
  }

  return sum % 10 === 0
}

export const cardPaymentSchema = z
  .object({
    cardNumber: z
      .string()
      .regex(/^\d{13,19}$/, 'Número de cartão inválido')
      .refine(passesLuhn, 'Número de cartão inválido'),

    expirationMonth: z.number().int().min(1).max(12),

    expirationYear: z
      .number()
      .int()
      .refine(
        (year) => (year >= 0 && year <= 99) || (year >= 2000 && year <= 2099),
        'Ano de validade inválido',
      ),

    securityCode: z.string().regex(/^\d{3,4}$/, 'Código de segurança inválido'),

    cardholderName: z.string().trim().max(30).optional(),

    installments: z.number().int().min(1).max(12).default(1),
  })
  .superRefine((data, ctx) => {
    const currentDate = new Date()
    const currentYear = currentDate.getFullYear()
    const currentMonth = currentDate.getMonth() + 1

    const expirationYear =
      data.expirationYear <= 99
        ? 2000 + data.expirationYear
        : data.expirationYear

    if (
      expirationYear < currentYear ||
      (expirationYear === currentYear && data.expirationMonth < currentMonth)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['expirationYear'],
        message: 'Cartão expirado.',
      })
    }
  })

export type CardPaymentInput = z.infer<typeof cardPaymentSchema>
