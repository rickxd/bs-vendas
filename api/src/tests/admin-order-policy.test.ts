import assert from 'node:assert/strict'
import { test } from 'node:test'
import { canTransitionAdminOrderStatus } from '../services/admin-order-policy.js'

test('allows only the operational order status progression', () => {
  assert.equal(canTransitionAdminOrderStatus('PAID', 'PROCESSING'), true)
  assert.equal(canTransitionAdminOrderStatus('PROCESSING', 'COMPLETED'), true)
  assert.equal(canTransitionAdminOrderStatus('PAID', 'COMPLETED'), false)
  assert.equal(canTransitionAdminOrderStatus('COMPLETED', 'PROCESSING'), false)
})
