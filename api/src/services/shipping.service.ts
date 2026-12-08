import { prisma } from '../lib/prisma.js'
import type { ShippingQuoteInput } from '../schemas/order.schema.js'
import { AppError } from '../utils/app-error.js'
import { getAvailableShippingQuotes } from './melhor-envio-shipping.service.js'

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

    const pricePix = product.pricePix?.toNumber() ?? null
    const priceCreditCard = product.priceCreditCard?.toNumber() ?? null

    const availablePrices = [pricePix, priceCreditCard].filter(
      (price): price is number => price !== null,
    )

    if (availablePrices.length === 0) {
      throw new AppError(
        400,
        `O produto "${product.name}" não possui preço disponível.`,
      )
    }

    const highestPrice = Math.max(...availablePrices)

    return {
      weightInGrams: product.weightInGrams,
      quantity: item.quantity,
      unitPriceInCents: Math.round(highestPrice * 100),
    }
  })

  const insuranceValueInCents = validatedItems.reduce(
    (total, item) => total + item.unitPriceInCents * item.quantity,
    0,
  )

  const insuranceValue = insuranceValueInCents / 100

  const packagingWeight = Number(
    process.env.MELHOR_ENVIO_PACKAGING_WEIGHT_GRAMS,
  )

  if (!Number.isSafeInteger(packagingWeight) || packagingWeight <= 0) {
    throw new AppError(500, 'Peso da embalagem não configurado corretamente.')
  }

  const weightInGrams =
    validatedItems.reduce(
      (total, item) => total + item.weightInGrams * item.quantity,
      0,
    ) + packagingWeight

  const fromPostalCode = process.env.MELHOR_ENVIO_FROM_POSTAL_CODE

  if (!fromPostalCode) {
    throw new AppError(500, 'CEP de origem não configurado.')
  }

  const quotes = await getAvailableShippingQuotes({
    fromPostalCode,
    toPostalCode: data.zipCode,
    weightInGrams,
    insuranceValue,
  })

  return quotes.map((quote) => ({
    id: quote.id,
    name: quote.name,
    company: quote.company.name,
    price: quote.price,
    deliveryTime: quote.delivery_time,
    deliveryRange: quote.delivery_range,
  }))
}
