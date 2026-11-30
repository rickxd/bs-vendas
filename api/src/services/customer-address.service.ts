import { prisma } from '../lib/prisma.js'
import type { z } from 'zod'
import type {
  customerAddressSchema,
  updateCustomerAddressSchema,
} from '../schemas/customer-address.schema.js'
import { AppError } from '../utils/app-error.js'

type CustomerAddressInput = z.infer<typeof customerAddressSchema>
type UpdateCustomerAddressInput = z.infer<typeof updateCustomerAddressSchema>

const addressSelection = {
  id: true,
  label: true,
  zipCode: true,
  street: true,
  number: true,
  complement: true,
  neighborhood: true,
  city: true,
  state: true,
  isDefault: true,
} as const

export async function listCustomerAddresses(customerId: string) {
  return prisma.customerAddress.findMany({
    where: { customerId },
    select: addressSelection,
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
  })
}

export async function createCustomerAddress(
  customerId: string,
  input: CustomerAddressInput,
) {
  return prisma.$transaction(async (tx) => {
    const existingCount = await tx.customerAddress.count({
      where: { customerId },
    })
    const isDefault = input.isDefault || existingCount === 0

    if (isDefault) {
      await tx.customerAddress.updateMany({
        where: { customerId },
        data: { isDefault: false },
      })
    }

    return tx.customerAddress.create({
      data: {
        ...input,
        customerId,
        isDefault,
      },
      select: addressSelection,
    })
  })
}

export async function updateCustomerAddress(
  customerId: string,
  addressId: string,
  input: UpdateCustomerAddressInput,
) {
  return prisma.$transaction(async (tx) => {
    const address = await tx.customerAddress.findFirst({
      where: { id: addressId, customerId },
      select: { id: true },
    })
    if (!address) throw new AppError(404, 'Endereço não encontrado.')

    if (input.isDefault) {
      await tx.customerAddress.updateMany({
        where: { customerId },
        data: { isDefault: false },
      })
    }

    return tx.customerAddress.update({
      where: { id: address.id },
      data: input,
      select: addressSelection,
    })
  })
}

export async function deleteCustomerAddress(
  customerId: string,
  addressId: string,
) {
  return prisma.$transaction(async (tx) => {
    const address = await tx.customerAddress.findFirst({
      where: { id: addressId, customerId },
      select: { id: true, isDefault: true },
    })
    if (!address) throw new AppError(404, 'Endereço não encontrado.')

    await tx.customerAddress.delete({ where: { id: address.id } })

    if (address.isDefault) {
      const nextAddress = await tx.customerAddress.findFirst({
        where: { customerId },
        orderBy: { createdAt: 'asc' },
        select: { id: true },
      })
      if (nextAddress) {
        await tx.customerAddress.update({
          where: { id: nextAddress.id },
          data: { isDefault: true },
        })
      }
    }
  })
}
