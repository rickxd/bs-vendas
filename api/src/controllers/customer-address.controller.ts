import type { RequestHandler } from 'express'
import { z } from 'zod'
import {
  customerAddressSchema,
  updateCustomerAddressSchema,
} from '../schemas/customer-address.schema.js'
import {
  createCustomerAddress,
  deleteCustomerAddress,
  listCustomerAddresses,
  updateCustomerAddress,
} from '../services/customer-address.service.js'
import { getAuthenticatedCustomer } from '../middlewares/customer-auth.js'

const addressIdSchema = z.object({ id: z.string().uuid() })

export const listCustomerAddressesController: RequestHandler = async (
  req,
  res,
) => {
  const customer = getAuthenticatedCustomer(req)
  res
    .set('Cache-Control', 'no-store')
    .json(await listCustomerAddresses(customer.id))
}

export const createCustomerAddressController: RequestHandler = async (
  req,
  res,
) => {
  const customer = getAuthenticatedCustomer(req)
  const input = customerAddressSchema.parse(req.body)
  res.status(201).json(await createCustomerAddress(customer.id, input))
}

export const updateCustomerAddressController: RequestHandler = async (
  req,
  res,
) => {
  const customer = getAuthenticatedCustomer(req)
  const { id } = addressIdSchema.parse(req.params)
  const input = updateCustomerAddressSchema.parse(req.body)
  res.json(await updateCustomerAddress(customer.id, id, input))
}

export const deleteCustomerAddressController: RequestHandler = async (
  req,
  res,
) => {
  const customer = getAuthenticatedCustomer(req)
  const { id } = addressIdSchema.parse(req.params)
  await deleteCustomerAddress(customer.id, id)
  res.status(204).end()
}
