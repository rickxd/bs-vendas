import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createOrderSchema } from '../schemas/order.schema.js'

const order = {
  customerName: 'Cliente',
  customerEmail: 'cliente@example.com',
  customerPhone: '11999999999',
  paymentMethod: 'PIX' as const,
  items: [
    {
      productId: '123e4567-e89b-12d3-a456-426614174000',
      quantity: 1,
      selectedOption: null,
    },
  ],
}

const delivery = {
  zipCode: '01001-000',
  street: 'Praça da Sé',
  number: '1',
  complement: null,
  neighborhood: 'Sé',
  city: 'São Paulo',
  state: 'SP',
}

test('delivery orders require a selected shipping quote', () => {
  const result = createOrderSchema.safeParse({
    ...order,
    fulfillmentType: 'DELIVERY',
    delivery,
  })

  assert.equal(result.success, false)
  if (!result.success) {
    assert.ok(
      result.error.issues.some((issue) => issue.path[0] === 'shippingQuote'),
    )
  }
})

test('pickup orders do not accept shipping quotes', () => {
  const result = createOrderSchema.safeParse({
    ...order,
    fulfillmentType: 'PICKUP',
    delivery: null,
    shippingQuote: { serviceId: 1, price: '12.50' },
  })

  assert.equal(result.success, false)
})

test('pickup orders remain valid without delivery or shipping quote', () => {
  const result = createOrderSchema.safeParse({
    ...order,
    fulfillmentType: 'PICKUP',
    delivery: null,
    shippingQuote: null,
  })

  assert.equal(result.success, true)
})

test('delivery orders accept a valid selected quote', () => {
  const result = createOrderSchema.safeParse({
    ...order,
    fulfillmentType: 'DELIVERY',
    delivery,
    shippingQuote: { serviceId: 1, price: '12.50' },
  })

  assert.equal(result.success, true)
})
