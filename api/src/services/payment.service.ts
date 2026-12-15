import { randomBytes } from 'node:crypto'
import { Prisma } from '../../generated/prisma/client.js'
import { prisma } from '../lib/prisma.js'
import type { CardPaymentInput } from '../schemas/payment.schema.js'
import { AppError } from '../utils/app-error.js'
import { markCardPaymentAsApproved } from './card-payment-approval.js'
import { getLatestCardPayment } from './card-payment-policy.js'
import { createProductionEntryForOrder } from './production-entry.service.js'
import {
  createRedeCardPayment,
  getRedeCardTransactionByReference,
} from './rede/rede-card.service.js'

function generateRedeReference(): string {
  return randomBytes(8).toString('hex').toUpperCase()
}

export async function reserveCardPayment(orderId: string) {
  try {
    return await prisma.$transaction(
      async (tx) => {
        const order = await tx.order.findUnique({
          where: { id: orderId },
          select: {
            status: true,
            totalValue: true,
            payments: {
              orderBy: { createdAt: 'desc' },
              select: {
                id: true,
                method: true,
                status: true,
                amount: true,
              },
            },
          },
        })

        if (!order) {
          throw new AppError(404, 'Pedido não encontrado.')
        }

        if (order.status !== 'PENDING_PAYMENT') {
          throw new AppError(409, 'Este pedido não está aguardando pagamento.')
        }

        const latestPayment = getLatestCardPayment(order.payments)

        if (
          latestPayment &&
          !['PENDING', 'DECLINED', 'CANCELLED', 'FAILED'].includes(
            latestPayment.status,
          )
        ) {
          throw new AppError(
            409,
            'Este pagamento não está disponível para processamento.',
          )
        }

        const payment =
          latestPayment?.status === 'PENDING'
            ? latestPayment
            : await tx.payment.create({
                data: {
                  orderId,
                  method: 'CREDIT_CARD',
                  amount: order.totalValue,
                  status: 'PENDING',
                },
                select: {
                  id: true,
                  amount: true,
                  status: true,
                },
              })

        const reference = generateRedeReference()

        const result = await tx.payment.updateMany({
          where: {
            id: payment.id,
            status: 'PENDING',
          },
          data: {
            status: 'PROCESSING',
            providerReference: reference,
          },
        })

        if (result.count !== 1) {
          throw new AppError(409, 'Não foi possível reservar este pagamento.')
        }

        return {
          paymentId: payment.id,
          amountInCents: Math.round(payment.amount.toNumber() * 100),
          reference,
        }
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    )
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2034'
    ) {
      throw new AppError(
        409,
        'Outra operação está processando este pedido. Consulte o status antes de tentar novamente.',
      )
    }

    throw error
  }
}

export async function processCardPayment(
  orderId: string,
  cardData: CardPaymentInput,
) {
  const reservation = await reserveCardPayment(orderId)

  try {
    await createRedeCardPayment({
      ...cardData,
      reference: reservation.reference,
      amount: reservation.amountInCents,
    })
  } catch {
    // Não sabemos se a Rede chegou a processar a cobrança.
    // Mantemos PROCESSING para evitar uma cobrança duplicada.
    throw new AppError(
      502,
      'Não foi possível confirmar o resultado do pagamento. Consulte o status antes de tentar novamente.',
    )
  }

  // A resposta da criação não é suficiente para aprovar o pagamento.
  // Consultamos a Rede e deixamos a reconciliação confirmar a captura.
  return reconcileCardPayment(reservation.paymentId)
}

export async function reconcileCardPayment(paymentId: string) {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    select: {
      id: true,
      orderId: true,
      method: true,
      status: true,
      amount: true,
      providerReference: true,
    },
  })

  if (!payment) {
    throw new AppError(404, 'Pagamento não encontrado.')
  }

  if (payment.method !== 'CREDIT_CARD') {
    throw new AppError(400, 'Este pagamento não é de cartão.')
  }

  const providerReference = payment.providerReference

  if (!providerReference || payment.status !== 'PROCESSING') {
    throw new AppError(
      409,
      'Este pagamento não está disponível para reconciliação.',
    )
  }

  let transaction

  try {
    transaction = await getRedeCardTransactionByReference(
      providerReference,
    )
  } catch {
    throw new AppError(502, 'Não foi possível consultar a transação na Rede.')
  }

  const authorization = transaction.authorization

  const expectedAmount = Math.round(payment.amount.toNumber() * 100)

  if (
    authorization.reference !== providerReference ||
    authorization.amount !== expectedAmount ||
    authorization.kind.toLowerCase() !== 'credit'
  ) {
    throw new AppError(
      502,
      'A transação consultada não corresponde ao pagamento.',
    )
  }

  if (authorization.status === 'Pending') {
    return {
      paymentId: payment.id,
      status: 'PROCESSING',
    }
  }

  if (authorization.status === 'Approved') {
    const capturedAmount = transaction.capture?.amount

    if (capturedAmount === undefined) {
      return {
        paymentId: payment.id,
        status: 'PROCESSING',
        message: 'Aguardando confirmação da captura.',
      }
    }

    if (capturedAmount !== expectedAmount) {
      return {
        paymentId: payment.id,
        status: 'PROCESSING',
        message: 'Pagamento em análise. Não tente realizar outro pagamento.',
      }
    }

    await prisma.$transaction(async (tx) => {
      await markCardPaymentAsApproved(
        tx,
        payment.id,
        payment.orderId,
        providerReference,
        authorization.tid,
      )
      await createProductionEntryForOrder(tx, payment.orderId, async (productId) => {
        await tx.$queryRaw`
          SELECT "id"
          FROM "Product"
          WHERE "id" = ${productId}::uuid
          FOR UPDATE
        `
      })
    })

    return {
      paymentId: payment.id,
      status: 'APPROVED',
      orderStatus: 'PAID',
    }
  }

  if (
    authorization.status === 'Denied' ||
    authorization.status === 'Canceled'
  ) {
    await prisma.$transaction(async (tx) => {
      const updatedPayment = await tx.payment.updateMany({
        where: {
          id: payment.id,
          status: 'PROCESSING',
          providerReference: payment.providerReference,
        },
        data: {
          status: authorization.status === 'Denied' ? 'DECLINED' : 'CANCELLED',
          transactionId: authorization.tid,
        },
      })

      if (updatedPayment.count !== 1) {
        throw new AppError(
          409,
          'O pagamento foi alterado durante a reconciliação.',
        )
      }

      const updatedOrder = await tx.order.updateMany({
        where: {
          id: payment.orderId,
          status: 'PENDING_PAYMENT',
        },
        data: {
          status: 'PENDING_PAYMENT',
        },
      })

      if (updatedOrder.count !== 1) {
        throw new AppError(
          409,
          'Não foi possível confirmar o estado do pedido.',
        )
      }
    })

    return {
      paymentId: payment.id,
      status: authorization.status === 'Denied' ? 'DECLINED' : 'CANCELLED',
    }
  }

  throw new AppError(
    502,
    'A Rede retornou um estado de pagamento não reconhecido.',
  )
}

export async function reconcileOrderCardPayment(orderId: string) {
  const payment = await prisma.payment.findFirst({
    where: {
      orderId,
      method: 'CREDIT_CARD',
      status: 'PROCESSING',
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    select: {
      id: true,
    },
  })

  if (!payment) {
    throw new AppError(
      404,
      'Nenhum pagamento de cartão em processamento foi encontrado.',
    )
  }

  return reconcileCardPayment(payment.id)
}
