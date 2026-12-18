import { Prisma } from '../../generated/prisma/client.js'
import { prisma } from '../lib/prisma.js'
import type {
  AdminOrderHistoryQuery,
  AdminOrderListQuery,
  UpdateAdminOrderStatusInput,
} from '../schemas/admin-order.schema.js'
import { AppError } from '../utils/app-error.js'
import {
  canTransitionAdminOrderStatus,
  type OperationalOrderStatus,
} from './admin-order-policy.js'

const adminOrderListSelect = {
  id: true,
  customerName: true,
  customerEmail: true,
  customerPhone: true,
  fulfillmentType: true,
  status: true,
  subtotal: true,
  shippingCost: true,
  totalValue: true,
  createdAt: true,
  updatedAt: true,
  items: {
    select: {
      id: true,
      productName: true,
      quantity: true,
      selectedOption: true,
    },
  },
  payments: {
    select: {
      method: true,
      status: true,
      amount: true,
      createdAt: true,
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  },
} satisfies Prisma.OrderSelect

const adminOrderDetailSelect = {
  ...adminOrderListSelect,
  customerId: true,
  deliveryZipCode: true,
  deliveryStreet: true,
  deliveryNumber: true,
  deliveryComplement: true,
  deliveryNeighborhood: true,
  deliveryCity: true,
  deliveryState: true,
  shippingServiceId: true,
  shippingServiceName: true,
  shippingCompany: true,
  shippingDeliveryTime: true,
  productionEntry: {
    select: {
      createdAt: true,
    },
  },
  items: {
    select: {
      id: true,
      productId: true,
      productName: true,
      quantity: true,
      unitPrice: true,
      selectedOption: true,
      productionUnits: {
        select: {
          id: true,
          status: true,
          allocationStatus: true,
          origin: true,
          completedAt: true,
        },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      },
    },
  },
} satisfies Prisma.OrderSelect

function getPagination(page: number, pageSize: number) {
  return {
    skip: (page - 1) * pageSize,
    take: pageSize,
  }
}

function getPaginationMetadata(page: number, pageSize: number, total: number) {
  return {
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  }
}

function getOrderWhere(
  query: Omit<AdminOrderListQuery, 'page' | 'pageSize'>,
): Prisma.OrderWhereInput {
  const search = query.search
  const orderIdSearch =
    search &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      search,
    )
      ? search
      : null
  const from = query.dateFrom
  const to = query.dateTo

  return {
    ...(query.status && { status: query.status }),
    ...(query.fulfillmentType && {
      fulfillmentType: query.fulfillmentType,
    }),
    ...(from || to
      ? {
          createdAt: {
            ...(from && { gte: from }),
            ...(to && { lte: to }),
          },
        }
      : {}),
    ...(query.paymentStatus || query.paymentMethod
      ? {
          payments: {
            some: {
              ...(query.paymentStatus && { status: query.paymentStatus }),
              ...(query.paymentMethod && { method: query.paymentMethod }),
            },
          },
        }
      : {}),
    ...(search && {
      OR: [
        ...(orderIdSearch ? [{ id: { equals: orderIdSearch } }] : []),
        { customerName: { contains: search, mode: 'insensitive' } },
        { customerEmail: { contains: search, mode: 'insensitive' } },
        { customerPhone: { contains: search, mode: 'insensitive' } },
      ],
    }),
  }
}

export async function getAdminOrderSummary() {
  const groupedOrders = await prisma.order.groupBy({
    by: ['status'],
    _count: { _all: true },
  })

  const orders = {
    PENDING_PAYMENT: 0,
    PAID: 0,
    PROCESSING: 0,
    COMPLETED: 0,
    CANCELLED: 0,
  }

  for (const group of groupedOrders) {
    orders[group.status] = group._count._all
  }

  return { orders }
}

export async function listAdminOrders(query: AdminOrderListQuery) {
  const where = getOrderWhere(query)
  const [items, total] = await Promise.all([
    prisma.order.findMany({
      where,
      select: adminOrderListSelect,
      ...getPagination(query.page, query.pageSize),
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    }),
    prisma.order.count({ where }),
  ])

  return {
    items,
    pagination: getPaginationMetadata(query.page, query.pageSize, total),
  }
}

export async function getAdminOrder(id: string) {
  const order = await prisma.order.findUnique({
    where: { id },
    select: {
      ...adminOrderDetailSelect,
      adminHistory: {
        take: 25,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: {
          id: true,
          actor: true,
          action: true,
          previousStatus: true,
          newStatus: true,
          reason: true,
          createdAt: true,
          admin: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  })

  if (!order) {
    throw new AppError(404, 'Pedido não encontrado.')
  }

  return order
}

export async function getAdminOrderHistory(
  orderId: string,
  query: AdminOrderHistoryQuery,
) {
  const orderExists = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true },
  })

  if (!orderExists) {
    throw new AppError(404, 'Pedido não encontrado.')
  }

  const where = { orderId }
  const [items, total] = await Promise.all([
    prisma.orderHistory.findMany({
      where,
      ...getPagination(query.page, query.pageSize),
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: {
        id: true,
        actor: true,
        action: true,
        previousStatus: true,
        newStatus: true,
        reason: true,
        createdAt: true,
        admin: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    }),
    prisma.orderHistory.count({ where }),
  ])

  return {
    items,
    pagination: getPaginationMetadata(query.page, query.pageSize, total),
  }
}

export async function updateAdminOrderStatus(
  orderId: string,
  adminId: string,
  input: UpdateAdminOrderStatusInput,
) {
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`
      SELECT "id"
      FROM "Order"
      WHERE "id" = ${orderId}::uuid
      FOR UPDATE
    `

    const order = await tx.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        status: true,
        payments: {
          where: { status: 'APPROVED' },
          select: { id: true },
          take: 1,
        },
      },
    })

    if (!order) {
      throw new AppError(404, 'Pedido não encontrado.')
    }

    if (
      order.status !== 'PAID' &&
      order.status !== 'PROCESSING' &&
      order.status !== 'COMPLETED'
    ) {
      throw new AppError(
        409,
        'Esta transição de status do pedido não é permitida.',
      )
    }

    const currentStatus: OperationalOrderStatus = order.status

    if (!canTransitionAdminOrderStatus(currentStatus, input.status)) {
      throw new AppError(
        409,
        'Esta transição de status do pedido não é permitida.',
      )
    }

    if (order.payments.length === 0) {
      throw new AppError(
        409,
        'Não é possível avançar um pedido sem pagamento aprovado.',
      )
    }

    const result = await tx.order.updateMany({
      where: {
        id: orderId,
        status: order.status,
      },
      data: { status: input.status },
    })

    if (result.count !== 1) {
      throw new AppError(409, 'O pedido foi alterado por outra operação.')
    }

    await tx.orderHistory.create({
      data: {
        orderId,
        adminId,
        actor: 'ADMIN',
        action: 'STATUS_CHANGED',
        previousStatus: order.status,
        newStatus: input.status,
        reason: input.reason ?? null,
      },
    })
  })

  return getAdminOrder(orderId)
}
