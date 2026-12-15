import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  createProductionEntryForOrder,
  type ProductionEntryTransaction,
} from '../services/production-entry.service.js'
import { AppError } from '../utils/app-error.js'

function createTransaction(
  overrides: Partial<ProductionEntryTransaction> = {},
): ProductionEntryTransaction {
  return {
    productionOrderEntry: {
      createMany: async () => ({ count: 1 }),
    },
    orderItem: {
      findMany: async () => [
        {
          id: 'item-1',
          productId: 'product-1',
          productName: 'Camisa',
          quantity: 2,
          selectedOption: 'M',
        },
        {
          id: 'item-2',
          productId: 'product-1',
          productName: 'Camisa',
          quantity: 1,
          selectedOption: 'M',
        },
        {
          id: 'item-3',
          productId: 'product-1',
          productName: 'Camisa',
          quantity: 1,
          selectedOption: 'G',
        },
      ],
    },
    productionBatch: {
      findFirst: async () => null,
      create: async ({ data }) => ({ id: `batch-${data.selectedOption}` }),
    },
    productionUnit: {
      createMany: async () => ({ count: 4 }),
    },
    productionHistory: {
      createMany: async () => ({ count: 4 }),
    },
    ...overrides,
  }
}

test('creates reserved production units grouped by product option', async () => {
  const lockedProducts: string[] = []
  const batches: string[] = []
  const units: Array<{
    id: string
    productionBatchId: string
    orderItemId: string
    selectedOption: string | null
    status: string
    allocationStatus: string
  }> = []
  const history: Array<{
    productionUnitId: string
    action: string
    newOrderItemId: string
  }> = []
  const tx = createTransaction({
    productionBatch: {
      findFirst: async ({ where }) => {
        batches.push(`find:${where.selectedOption}`)
        return null
      },
      create: async ({ data }) => {
        batches.push(`create:${data.selectedOption}`)
        return { id: `batch-${data.selectedOption}` }
      },
    },
    productionUnit: {
      createMany: async ({ data }) => {
        units.push(...data)
        return { count: data.length }
      },
    },
    productionHistory: {
      createMany: async ({ data }) => {
        history.push(...data)
        return { count: data.length }
      },
    },
  })

  assert.equal(
    await createProductionEntryForOrder(tx, 'order-1', async (productId) => {
      lockedProducts.push(productId)
    }),
    true,
  )
  assert.deepEqual(lockedProducts, ['product-1'])
  assert.deepEqual(batches, [
    'find:G',
    'create:G',
    'find:M',
    'create:M',
  ])
  assert.equal(units.length, 4)
  assert.equal(history.length, 4)
  assert.equal(units.filter((unit) => unit.selectedOption === 'M').length, 3)
  assert.equal(units.filter((unit) => unit.selectedOption === 'G').length, 1)
  assert.ok(units.every((unit) => unit.status === 'PENDING'))
  assert.ok(units.every((unit) => unit.allocationStatus === 'RESERVED'))
  assert.ok(history.every((record) => record.action === 'CREATED'))
  assert.ok(
    history.every((record) => {
      const unit = units.find(
        (candidate) => candidate.id === record.productionUnitId,
      )
      return unit?.orderItemId === record.newOrderItemId
    }),
  )
})

test('does not duplicate production for an order already registered', async () => {
  let itemsRead = false
  const tx = createTransaction({
    productionOrderEntry: {
      createMany: async () => ({ count: 0 }),
    },
    orderItem: {
      findMany: async () => {
        itemsRead = true
        return []
      },
    },
  })

  assert.equal(
    await createProductionEntryForOrder(tx, 'order-1', async () => {}),
    false,
  )
  assert.equal(itemsRead, false)
})

test('rejects orders without valid production quantities', async () => {
  const tx = createTransaction({
    orderItem: {
      findMany: async () => [
        {
          id: 'item-1',
          productId: 'product-1',
          productName: 'Camisa',
          quantity: 0,
          selectedOption: null,
        },
      ],
    },
  })

  await assert.rejects(
    createProductionEntryForOrder(tx, 'order-1', async () => {}),
    (error: unknown) =>
      error instanceof AppError &&
      error.statusCode === 409 &&
      error.message ===
        'O pedido não possui itens válidos para iniciar a produção.',
  )
})
