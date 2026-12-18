import { prisma } from '../lib/prisma.js'
import type { ShippingQuoteInput } from '../schemas/order.schema.js'
import { AppError } from '../utils/app-error.js'
import { getCorreiosPrices } from './correios/correios-price.service.js'
import { getEffectivePrice } from './product-pricing.service.js'

export async function calculateShippingQuote(data: ShippingQuoteInput) {
  const productIds = [...new Set(data.items.map((item) => item.productId))]

  const products = await prisma.product.findMany({
    where: {
      id: { in: productIds },
      isActive: true,
      isAvailable: true,
      category: {
        isActive: true,
      },
    },
    select: {
      id: true,
      name: true,
      weightInGrams: true,
      pricePix: true,
      priceCreditCard: true,
    },
  })

  if (products.length !== productIds.length) {
    throw new AppError(
      400,
      'Um ou mais produtos não estão disponíveis para compra.',
    )
  }

  const validatedItems = data.items.map((item) => {
    const product = products.find((product) => product.id === item.productId)

    if (!product) {
      throw new AppError(400, 'Produto não encontrado.')
    }

    if (product.weightInGrams === null) {
      throw new AppError(
        400,
        `O produto "${product.name}" não possui peso cadastrado.`,
      )
    }

    const unitPrice = getEffectivePrice(
      product.pricePix,
      product.priceCreditCard,
      data.paymentMethod,
    )

    return {
      weightInGrams: product.weightInGrams,
      quantity: item.quantity,
      unitPriceInCents: Math.round(unitPrice * 100),
    }
  })

  const insuranceValueInCents = validatedItems.reduce(
    (total, item) => total + item.unitPriceInCents * item.quantity,
    0,
  )

  const insuranceValue = insuranceValueInCents / 100

  const packagingWeight = Number(process.env.CORREIOS_PACKAGING_WEIGHT_GRAMS)

  if (!Number.isSafeInteger(packagingWeight) || packagingWeight <= 0) {
    throw new AppError(500, 'Peso da embalagem não configurado corretamente.')
  }

  const weightInGrams =
    validatedItems.reduce(
      (total, item) => total + item.weightInGrams * item.quantity,
      0,
    ) + packagingWeight

  if (!Number.isSafeInteger(weightInGrams) || weightInGrams <= 0) {
    throw new AppError(400, 'Peso total da encomenda inválido.')
  }
  const fromPostalCode = process.env.CORREIOS_FROM_POSTAL_CODE

  if (!fromPostalCode) {
    throw new AppError(500, 'CEP de origem não configurado.')
  }

  if (!/^\d{8}$/.test(fromPostalCode.replace(/\D/g, ''))) {
    throw new AppError(500, 'CEP de origem inválido.')
  }

  const lengthInCm = Number(process.env.CORREIOS_PACKAGE_LENGTH_CM)
  const widthInCm = Number(process.env.CORREIOS_PACKAGE_WIDTH_CM)
  const heightInCm = Number(process.env.CORREIOS_PACKAGE_HEIGHT_CM)

  if (
    ![lengthInCm, widthInCm, heightInCm].every(
      (dimension) => Number.isFinite(dimension) && dimension > 0,
    )
  ) {
    throw new AppError(
      500,
      'Dimensões da embalagem não configuradas corretamente.',
    )
  }

  const quotes = await getCorreiosPrices({
    originPostalCode: fromPostalCode,
    destinationPostalCode: data.zipCode,
    weightInGrams,
    insuranceValue,
    lengthInCm,
    widthInCm,
    heightInCm,
  })

  return quotes.map((quote) => ({
    code: quote.code,
    name: quote.name,
    company: 'Correios',
    price: quote.price,
  }))
}
