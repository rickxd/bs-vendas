import assert from 'node:assert/strict'
import { test } from 'node:test'
import { adminOrderListQuerySchema } from '../schemas/admin-order.schema.js'

test('parses date filters as inclusive UTC calendar days', () => {
  const result = adminOrderListQuerySchema.parse({
    dateFrom: '2026-12-01',
    dateTo: '2026-12-15',
    paymentStatus: 'APPROVED',
    paymentMethod: 'PIX',
  })

  assert.equal(result.dateFrom?.toISOString(), '2026-12-01T00:00:00.000Z')
  assert.equal(result.dateTo?.toISOString(), '2026-12-15T23:59:59.999Z')
  assert.equal(result.paymentStatus, 'APPROVED')
  assert.equal(result.paymentMethod, 'PIX')
})

test('rejects a date range whose start is after its end', () => {
  const result = adminOrderListQuerySchema.safeParse({
    dateFrom: '2026-12-16',
    dateTo: '2026-12-15',
  })

  assert.equal(result.success, false)
})
