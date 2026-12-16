import { createHash } from 'node:crypto'
import { prisma } from '../../lib/prisma.js'
import type { RedePixWebhookInput } from '../../schemas/rede-webhook.schema.js'
import { createProductionEntryForOrder } from '../production-entry.service.js'
import { getRedePixTransaction } from './rede-pix.service.js'

export async function registerRedeWebhookEvent(data: RedePixWebhookInput) {
  const receivedAt = new Date()
  const availableAt = new Date(receivedAt.getTime() + 10 * 60 * 1000)

  const idempotencyData = JSON.stringify([
    data.companyNumber,
    [...data.events].sort(),
    data.data.id,
  ])

  const idempotencyKey = createHash('sha256')
    .update(idempotencyData)
    .digest('hex')

  return prisma.redeWebhookEvent.upsert({
    where: {
      idempotencyKey,
    },
    create: {
      idempotencyKey,
      companyNumber: data.companyNumber,
      events: data.events,
      transactionId: data.data.id,
      payload: data,
      receivedAt,
      availableAt,
    },
    update: {},
  })
}

export async function claimNextRedeWebhookEvent() {
  const now = new Date()

  const event = await prisma.redeWebhookEvent.findFirst({
    where: {
      status: 'PENDING',
      availableAt: {
        lte: now,
      },
    },
    orderBy: [{ availableAt: 'asc' }, { receivedAt: 'asc' }],
  })

  if (!event) {
    return null
  }

  const result = await prisma.redeWebhookEvent.updateMany({
    where: {
      id: event.id,
      status: 'PENDING',
      availableAt: {
        lte: now,
      },
    },
    data: {
      status: 'PROCESSING',
      processingStartedAt: now,
      attempts: {
        increment: 1,
      },
    },
  })

  if (result.count === 0) {
    return null
  }

  return prisma.redeWebhookEvent.findUnique({
    where: {
      id: event.id,
    },
  })
}

export async function completeRedeWebhookEvent(eventId: string) {
  return prisma.redeWebhookEvent.update({
    where: {
      id: eventId,
    },
    data: {
      status: 'PROCESSED',
      processedAt: new Date(),
      processingStartedAt: null,
      lastError: null,
    },
  })
}

export async function retryRedeWebhookEvent(
  eventId: string,
  attempts: number,
  error: unknown,
) {
  const maxAttempts = 5

  if (attempts >= maxAttempts) {
    return prisma.redeWebhookEvent.update({
      where: {
        id: eventId,
      },
      data: {
        status: 'FAILED',
        processingStartedAt: null,
        lastError:
          error instanceof Error
            ? error.message
            : 'Erro desconhecido ao processar a notificação.',
      },
    })
  }

  const delayMinutes = 2 ** (attempts - 1)

  return prisma.redeWebhookEvent.update({
    where: {
      id: eventId,
    },
    data: {
      status: 'PENDING',
      processingStartedAt: null,
      availableAt: new Date(Date.now() + delayMinutes * 60 * 1000),
      lastError:
        error instanceof Error
          ? error.message
          : 'Erro desconhecido ao processar a notificação.',
    },
  })
}

export async function reschedulePendingRedeWebhookEvent(eventId: string) {
  return prisma.redeWebhookEvent.update({
    where: {
      id: eventId,
    },
    data: {
      status: 'PENDING',
      processingStartedAt: null,
      availableAt: new Date(Date.now() + 2 * 60 * 1000),
    },
  })
}

export async function findPaymentByTransactionId(transactionId: string) {
  return prisma.payment.findFirst({
    where: {
      transactionId,
      provider: 'REDE',
    },
    include: {
      order: true,
    },
  })
}

export async function getApprovedRedePixTransaction(transactionId: string) {
  const transaction = await getRedePixTransaction(transactionId)

  if (!('authorization' in transaction)) {
    return null
  }

  return transaction.authorization
}

export function validateRedePixApproval(
  authorization: NonNullable<
    Awaited<ReturnType<typeof getApprovedRedePixTransaction>>
  >,
  payment: NonNullable<Awaited<ReturnType<typeof findPaymentByTransactionId>>>,
  transactionId: string,
  companyNumber: string,
  expectedAffiliation: string,
): boolean {
  const expectedAmount = Math.round(payment.amount.toNumber() * 100)

  return (
    authorization.status === 'Approved' &&
    authorization.kind === 'Pix' &&
    authorization.tid === transactionId &&
    authorization.reference === payment.providerReference &&
    authorization.amount === expectedAmount &&
    authorization.returnCode === '00' &&
    String(authorization.affiliation) === expectedAffiliation &&
    companyNumber === expectedAffiliation
  )
}

export async function markRedePixAsApproved(
  paymentId: string,
  orderId: string,
) {
  return prisma.$transaction(async (tx) => {
    const paymentUpdate = await tx.payment.updateMany({
      where: {
        id: paymentId,
        status: 'PENDING',
      },
      data: {
        status: 'APPROVED',
      },
    })

    if (paymentUpdate.count === 0) {
      const currentPayment = await tx.payment.findUnique({
        where: { id: paymentId },
        select: { status: true },
      })

      if (currentPayment?.status !== 'APPROVED') {
        throw new Error('O pagamento não está pendente nem aprovado.')
      }

      const currentOrder = await tx.order.findUnique({
        where: { id: orderId },
        select: { status: true },
      })

      if (currentOrder?.status !== 'PAID') {
        throw new Error(
          'O pagamento está aprovado, mas o pedido não está pago.',
        )
      }

      return {
        paymentApproved: true,
        orderUpdated: false,
        orderStatus: 'PAID',
      }
    }

    const orderUpdate = await tx.order.updateMany({
      where: {
        id: orderId,
        status: 'PENDING_PAYMENT',
      },
      data: {
        status: 'PAID',
      },
    })

    if (orderUpdate.count !== 1) {
      throw new Error('Não foi possível confirmar o estado do pedido.')
    }

    await createProductionEntryForOrder(tx, orderId, async (productId) => {
      await tx.$queryRaw`
        SELECT "id"
        FROM "Product"
        WHERE "id" = ${productId}::uuid
        FOR UPDATE
      `
    })

    return {
      paymentApproved: true,
      orderUpdated: true,
      orderStatus: 'PAID',
    }
  })
}

export async function processRedeWebhookEvent(eventId: string) {
  const event = await prisma.redeWebhookEvent.findUnique({
    where: {
      id: eventId,
    },
  })

  if (!event || event.status !== 'PROCESSING') {
    throw new Error('Evento não encontrado ou não está em processamento.')
  }

  if (!event.events.includes('PV.UPDATE_TRANSACTION_PIX')) {
    await completeRedeWebhookEvent(event.id)

    return {
      status: 'IGNORED' as const,
    }
  }

  const payment = await findPaymentByTransactionId(event.transactionId)

  if (!payment) {
    throw new Error(
      'Nenhum pagamento foi encontrado para a transação recebida.',
    )
  }

  const authorization = await getApprovedRedePixTransaction(event.transactionId)

  if (!authorization) {
    await reschedulePendingRedeWebhookEvent(event.id)

    return {
      status: 'PENDING' as const,
    }
  }

  const expectedAffiliation = process.env.REDE_AFFILIATION

  if (!expectedAffiliation) {
    throw new Error('REDE_AFFILIATION não está configurada.')
  }

  const isValid = validateRedePixApproval(
    authorization,
    payment,
    event.transactionId,
    event.companyNumber,
    expectedAffiliation,
  )

  if (!isValid) {
    throw new Error(
      'Os dados da autorização não correspondem ao pagamento esperado.',
    )
  }

  const result = await markRedePixAsApproved(payment.id, payment.orderId)

  await completeRedeWebhookEvent(event.id)

  return {
    status: 'PROCESSED' as const,
    ...result,
  }
}

export async function recoverAbandonedRedeWebhookEvents() {
  const timeout = 5 * 60 * 1000
  const cutoff = new Date(Date.now() - timeout)

  return prisma.redeWebhookEvent.updateMany({
    where: {
      status: 'PROCESSING',
      processingStartedAt: {
        lt: cutoff,
      },
    },
    data: {
      status: 'PENDING',
      availableAt: new Date(),
      processingStartedAt: null,
      lastError: 'Processamento interrompido. Evento devolvido à fila.',
    },
  })
}
