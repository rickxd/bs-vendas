import { createHash, randomBytes } from 'node:crypto'
import type { Prisma } from '../../generated/prisma/client.js'
import { PaymentMethod } from '../../generated/prisma/client.js'
import { prisma } from '../lib/prisma.js'
import type { CreateOrderInput } from '../schemas/order.schema.js'
import { AppError } from '../utils/app-error.js'
import type { AuthenticatedCustomer } from './auth.service.js'
import { getEffectivePrice } from './product-pricing.service.js'
import { calculateShippingQuote } from './shipping.service.js'
import { createRedePix } from './rede/rede-pix.service.js'

async function validateOrderItems(
  tx: Prisma.TransactionClient,
  items: CreateOrderInput['items'],
  paymentMethod: PaymentMethod,
  fulfillmentType: CreateOrderInput['fulfillmentType'],
) {
  const productIds = [...new Set(items.map((item) => item.productId))]

  const products = await tx.product.findMany({
    where: {
      id: { in: productIds },
      isActive: true,
      isAvailable: true,
      category: {
        isActive: true,
      },
    },
  })

  if (products.length !== productIds.length) {
    throw new AppError(
      400,
      'Um ou mais produtos não estão disponíveis para compra.',
    )
  }

  return items.map((item) => {
    const product = products.find((product) => product.id === item.productId)

    if (!product) {
      throw new AppError(400, 'Produto não encontrado.')
    }

    if (fulfillmentType === 'DELIVERY' && product.weightInGrams === null) {
      throw new AppError(
        400,
        `O produto "${product.name}" não possui peso cadastrado.`,
      )
    }

    if (product.options.length > 0) {
      if (!item.selectedOption) {
        throw new AppError(
          400,
          `Selecione uma opção para o produto "${product.name}".`,
        )
      }

      if (!product.options.includes(item.selectedOption)) {
        throw new AppError(
          400,
          `A opção selecionada para "${product.name}" é inválida.`,
        )
      }
    } else if (item.selectedOption) {
      throw new AppError(400, `O produto "${product.name}" não possui opções.`)
    }

    const unitPrice = getEffectivePrice(
      product.pricePix,
      product.priceCreditCard,
      paymentMethod,
    )

    return {
      productId: product.id,
      productName: product.name,
      quantity: item.quantity,
      unitPrice,
      selectedOption: item.selectedOption ?? null,
      weightInGrams: product.weightInGrams,
    }
  })
}

function generateCheckoutToken(): string {
  return randomBytes(32).toString('hex')
}

function hashCheckoutToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

async function validateSelectedShippingQuote(data: CreateOrderInput) {
  if (data.fulfillmentType === 'PICKUP') {
    return { quote: null, shippingCostInCents: 0 }
  }

  const delivery = data.delivery
  const selectedQuote = data.shippingQuote

  if (!delivery || !selectedQuote) {
    throw new AppError(400, 'Endereço e opção de frete são obrigatórios.')
  }

  const availableQuotes = await calculateShippingQuote({
    zipCode: delivery.zipCode,
    paymentMethod: data.paymentMethod,
    items: data.items,
  })
  const quote = availableQuotes.find(
    (availableQuote) => availableQuote.code === selectedQuote.serviceCode,
  )

  if (!quote) {
    throw new AppError(
      409,
      'A opção de frete não está mais disponível. Atualize a cotação.',
    )
  }

  const shippingCostInCents = Math.round(Number(quote.price) * 100)
  const selectedPriceInCents = Math.round(Number(selectedQuote.price) * 100)

  if (
    !Number.isSafeInteger(shippingCostInCents) ||
    shippingCostInCents <= 0 ||
    selectedPriceInCents !== shippingCostInCents
  ) {
    throw new AppError(
      409,
      'O valor do frete mudou. Atualize a cotação e selecione novamente.',
    )
  }

  return { quote, shippingCostInCents }
}

export async function createOrder(
  data: CreateOrderInput,
  customer?: AuthenticatedCustomer,
) {
  const checkoutToken = customer ? null : generateCheckoutToken()
  const shippingSelection = await validateSelectedShippingQuote(data)
  const order = await prisma.$transaction(async (tx) => {
    const validatedItems = await validateOrderItems(
      tx,
      data.items,
      data.paymentMethod,
      data.fulfillmentType,
    )

    // Calcula os valores em centavos para evitar imprecisão decimal.
    const subtotalInCents = validatedItems.reduce(
      (total, item) => total + Math.round(item.unitPrice * 100) * item.quantity,
      0,
    )

    const shippingCostInCents = shippingSelection.shippingCostInCents
    const totalValueInCents = subtotalInCents + shippingCostInCents

    const subtotal = (subtotalInCents / 100).toFixed(2)
    const shippingCost = (shippingCostInCents / 100).toFixed(2)
    const totalValue = (totalValueInCents / 100).toFixed(2)

    const order = await tx.order.create({
      data: {
        customerId: customer?.id ?? null,
        checkoutTokenHash: checkoutToken
          ? hashCheckoutToken(checkoutToken)
          : null,
        customerName: customer?.name ?? data.customerName,
        customerEmail: customer?.email ?? data.customerEmail,
        customerPhone: customer?.phone ?? data.customerPhone,

        fulfillmentType: data.fulfillmentType,

        subtotal,
        shippingCost,
        totalValue,
        shippingServiceCode: shippingSelection.quote?.code ?? null,
        shippingServiceName: shippingSelection.quote?.name ?? null,
        shippingCompany: shippingSelection.quote?.company ?? null,
        // shippingDeliveryTime: shippingSelection.quote?.deliveryTime ?? null,
        shippingDeliveryTime: null,

        deliveryZipCode: data.delivery?.zipCode ?? null,
        deliveryStreet: data.delivery?.street ?? null,
        deliveryNumber: data.delivery?.number ?? null,
        deliveryComplement: data.delivery?.complement ?? null,
        deliveryNeighborhood: data.delivery?.neighborhood ?? null,
        deliveryCity: data.delivery?.city ?? null,
        deliveryState: data.delivery?.state ?? null,

        items: {
          create: validatedItems.map((item) => ({
            productId: item.productId,
            productName: item.productName,
            quantity: item.quantity,
            unitPrice: (Math.round(item.unitPrice * 100) / 100).toFixed(2),
            selectedOption: item.selectedOption,
          })),
        },

        payments: {
          create: {
            method: data.paymentMethod,
            amount: totalValue,
          },
        },
      },
      include: {
        items: true,
        payments: true,
      },
    })

    return order
  })

  const { checkoutTokenHash, ...publicOrder } = order
  void checkoutTokenHash

  if (data.paymentMethod === PaymentMethod.PIX) {
    const payment = order.payments[0]
    const reference = `bryan-${payment.id}`

    try {
      const pixResponse = await createRedePix({
        kind: 'Pix',
        reference,
        amount: Math.round(payment.amount.toNumber() * 100),
      })

      const updatedPayment = await prisma.payment.update({
        where: {
          id: payment.id,
        },
        data: {
          transactionId: pixResponse.tid,
          providerReference: pixResponse.reference,
          pixQrCodeData: pixResponse.qrCodeResponse.qrCodeData,
          pixExpiresAt: new Date(pixResponse.qrCodeResponse.dateTimeExpiration),
        },
      })

      return {
        ...publicOrder,
        payments: [updatedPayment],
        ...(checkoutToken && { checkoutToken }),
      }
    } catch (error) {
      await prisma.payment.update({
        where: {
          id: payment.id,
        },
        data: {
          status: 'FAILED',
        },
      })

      throw error
    }
  }

  return {
    ...publicOrder,
    ...(checkoutToken && { checkoutToken }),
  }
}

const customerOrderSelection = {
  id: true,
  customerName: true,
  customerEmail: true,
  fulfillmentType: true,
  status: true,
  subtotal: true,
  shippingCost: true,
  totalValue: true,
  deliveryZipCode: true,
  deliveryStreet: true,
  deliveryNumber: true,
  deliveryComplement: true,
  deliveryNeighborhood: true,
  deliveryCity: true,
  deliveryState: true,
  shippingServiceCode: true,
  shippingServiceName: true,
  shippingCompany: true,
  shippingDeliveryTime: true,
  createdAt: true,
  items: {
    select: {
      id: true,
      productName: true,
      quantity: true,
      unitPrice: true,
      selectedOption: true,
    },
  },
  payments: {
    select: {
      method: true,
      status: true,
      amount: true,
    },
  },
} satisfies Prisma.OrderSelect

export async function listCustomerOrders(customerId: string) {
  return prisma.order.findMany({
    where: { customerId },
    select: customerOrderSelection,
    orderBy: { createdAt: 'desc' },
  })
}

export async function getCustomerOrder(customerId: string, orderId: string) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, customerId },
    select: customerOrderSelection,
  })

  if (!order) throw new AppError(404, 'Pedido não encontrado.')
  return order
}

export async function getOrderPaymentStatus(id: string) {
  const order = await prisma.order.findUnique({
    where: { id },
    select: {
      id: true,
      status: true,
      payments: {
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: {
          method: true,
          status: true,
        },
      },
    },
  })

  if (!order) {
    throw new AppError(404, 'Pedido não encontrado.')
  }

  return {
    id: order.id,
    orderStatus: order.status,
    payments: order.payments,
  }
}
