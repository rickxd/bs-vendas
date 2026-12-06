import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  markCardPaymentAsApproved,
  type CardPaymentApprovalTransaction,
} from '../services/card-payment-approval.js'
import { getLatestCardPayment } from '../services/card-payment-policy.js'
import { AppError } from '../utils/app-error.js'

test('marks the card payment approved and the order paid', async () => {
  const calls: unknown[] = []
  const tx: CardPaymentApprovalTransaction = {
    payment: {
      updateMany: async (args) => {
        calls.push(['payment', args])
        return { count: 1 }
      },
    },
    order: {
      updateMany: async (args) => {
        calls.push(['order', args])
        return { count: 1 }
      },
    },
  }

  await markCardPaymentAsApproved(
    tx,
    'payment-id',
    'order-id',
    'reference',
    'transaction-id',
  )

  assert.deepEqual(calls, [
    [
      'payment',
      {
        where: {
          id: 'payment-id',
          status: 'PROCESSING',
          providerReference: 'reference',
        },
        data: {
          status: 'APPROVED',
          transactionId: 'transaction-id',
        },
      },
    ],
    [
      'order',
      {
        where: {
          id: 'order-id',
          status: 'PENDING_PAYMENT',
        },
        data: {
          status: 'PAID',
        },
      },
    ],
  ])
})

test('rejects approval if the order is no longer awaiting payment', async () => {
  let paymentUpdated = false
  const tx: CardPaymentApprovalTransaction = {
    payment: {
      updateMany: async () => {
        paymentUpdated = true
        return { count: 1 }
      },
    },
    order: {
      updateMany: async () => ({ count: 0 }),
    },
  }

  await assert.rejects(
    markCardPaymentAsApproved(
      tx,
      'payment-id',
      'order-id',
      'reference',
      'transaction-id',
    ),
    (error: unknown) =>
      error instanceof AppError &&
      error.statusCode === 409 &&
      error.message === 'Não foi possível confirmar o estado do pedido.',
  )
  assert.equal(paymentUpdated, true)
})

test('rejects card payment for an order created with Pix', () => {
  assert.throws(
    () =>
      getLatestCardPayment([
        { id: 'pix-payment', method: 'PIX' },
      ]),
    (error: unknown) =>
      error instanceof AppError &&
      error.statusCode === 409 &&
      error.message ===
        'Este pedido não foi criado exclusivamente para pagamento com cartão.',
  )
})

test('selects the most recent card payment when retries exist', () => {
  const latestPayment = { id: 'latest', method: 'CREDIT_CARD' }

  assert.equal(
    getLatestCardPayment([
      latestPayment,
      { id: 'previous', method: 'CREDIT_CARD' },
    ]),
    latestPayment,
  )
})
