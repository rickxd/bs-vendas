import { Prisma } from '../../generated/prisma/client.js'
import { prisma } from '../lib/prisma.js'
import type {
  ProductionBatchListQuery,
  UpdateProductionUnitAllocationInput,
  UpdateProductionUnitStatusInput,
} from '../schemas/production-batch.schema.js'
import { AppError } from '../utils/app-error.js'

const productionUnitSelect = {
  id: true,
  productionBatchId: true,
  orderItemId: true,
  productName: true,
  selectedOption: true,
  origin: true,
  status: true,
  allocationStatus: true,
  createdAt: true,
  updatedAt: true,
  completedAt: true,
  orderItem: {
    select: {
      id: true,
      orderId: true,
      order: {
        select: {
          status: true,
        },
      },
    },
  },
} satisfies Prisma.ProductionUnitSelect

const mutationUnitSelect = {
  id: true,
  productionBatchId: true,
  orderItemId: true,
  status: true,
  allocationStatus: true,
  productionBatch: {
    select: {
      id: true,
      status: true,
      productId: true,
      selectedOption: true,
    },
  },
} satisfies Prisma.ProductionUnitSelect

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

export async function getProductionSummary() {
  const [
    openBatches,
    closedBatches,
    pendingUnits,
    inProgressUnits,
    completedUnits,
    availableUnits,
    reservedUnits,
  ] = await Promise.all([
    prisma.productionBatch.count({ where: { status: 'OPEN' } }),
    prisma.productionBatch.count({ where: { status: 'CLOSED' } }),
    prisma.productionUnit.count({ where: { status: 'PENDING' } }),
    prisma.productionUnit.count({ where: { status: 'IN_PROGRESS' } }),
    prisma.productionUnit.count({ where: { status: 'COMPLETED' } }),
    prisma.productionUnit.count({ where: { allocationStatus: 'AVAILABLE' } }),
    prisma.productionUnit.count({ where: { allocationStatus: 'RESERVED' } }),
  ])

  return {
    batches: { open: openBatches, closed: closedBatches },
    units: {
      pending: pendingUnits,
      inProgress: inProgressUnits,
      completed: completedUnits,
      available: availableUnits,
      reserved: reservedUnits,
    },
  }
}

export async function listProductionBatches(
  query: ProductionBatchListQuery,
) {
  const where: Prisma.ProductionBatchWhereInput = {
    ...(query.status && { status: query.status }),
    ...(query.productId && { productId: query.productId }),
    ...(query.selectedOption && { selectedOption: query.selectedOption }),
  }
  const pagination = getPagination(query.page, query.pageSize)

  const [items, total] = await Promise.all([
    prisma.productionBatch.findMany({
      where,
      ...pagination,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      include: {
        _count: {
          select: { units: true },
        },
      },
    }),
    prisma.productionBatch.count({ where }),
  ])

  return {
    items,
    pagination: getPaginationMetadata(query.page, query.pageSize, total),
  }
}

export async function getProductionBatch(
  id: string,
  page: number,
  pageSize: number,
) {
  const [batch, units, total] = await Promise.all([
    prisma.productionBatch.findUnique({
      where: { id },
    }),
    prisma.productionUnit.findMany({
      where: { productionBatchId: id },
      select: productionUnitSelect,
      ...getPagination(page, pageSize),
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    }),
    prisma.productionUnit.count({
      where: { productionBatchId: id },
    }),
  ])

  if (!batch) {
    throw new AppError(404, 'Lote de produção não encontrado.')
  }

  return {
    ...batch,
    units,
    pagination: getPaginationMetadata(page, pageSize, total),
  }
}

export async function getProductionUnitHistory(
  unitId: string,
  page: number,
  pageSize: number,
) {
  const unit = await prisma.productionUnit.findUnique({
    where: { id: unitId },
    select: { id: true },
  })

  if (!unit) {
    throw new AppError(404, 'Unidade de produção não encontrada.')
  }

  const where = { productionUnitId: unitId }
  const [items, total] = await Promise.all([
    prisma.productionHistory.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: {
        id: true,
        actor: true,
        action: true,
        previousStatus: true,
        newStatus: true,
        previousAllocationStatus: true,
        newAllocationStatus: true,
        previousOrderItemId: true,
        newOrderItemId: true,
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
    prisma.productionHistory.count({ where }),
  ])

  return {
    items,
    pagination: getPaginationMetadata(page, pageSize, total),
  }
}

async function lockProductionBatch(
  tx: Prisma.TransactionClient,
  batchId: string,
) {
  await tx.$queryRaw`
    SELECT "id"
    FROM "ProductionBatch"
    WHERE "id" = ${batchId}::uuid
    FOR UPDATE
  `

  const batch = await tx.productionBatch.findUnique({
    where: { id: batchId },
    select: {
      id: true,
      status: true,
      productId: true,
      selectedOption: true,
    },
  })

  if (!batch) {
    throw new AppError(404, 'Lote de produção não encontrado.')
  }

  return batch
}

async function getLockedOpenUnit(
  tx: Prisma.TransactionClient,
  unitId: string,
) {
  const initialUnit = await tx.productionUnit.findUnique({
    where: { id: unitId },
    select: { productionBatchId: true },
  })

  if (!initialUnit) {
    throw new AppError(404, 'Unidade de produção não encontrada.')
  }

  const batch = await lockProductionBatch(tx, initialUnit.productionBatchId)
  const unit = await tx.productionUnit.findUnique({
    where: { id: unitId },
    select: mutationUnitSelect,
  })

  if (!unit) {
    throw new AppError(404, 'Unidade de produção não encontrada.')
  }

  if (batch.status !== 'OPEN') {
    throw new AppError(
      409,
      'Não é possível alterar unidades de um lote encerrado.',
    )
  }

  return unit
}

function canTransitionStatus(
  current: UpdateProductionUnitStatusInput['status'],
  next: UpdateProductionUnitStatusInput['status'],
) {
  if (current === next) return true

  return (
    (current === 'PENDING' &&
      (next === 'IN_PROGRESS' || next === 'COMPLETED')) ||
    (current === 'IN_PROGRESS' &&
      (next === 'PENDING' || next === 'COMPLETED')) ||
    (current === 'COMPLETED' && next === 'IN_PROGRESS')
  )
}

export async function updateProductionUnitStatus(
  unitId: string,
  adminId: string,
  input: UpdateProductionUnitStatusInput,
) {
  return prisma.$transaction(async (tx) => {
    const unit = await getLockedOpenUnit(tx, unitId)

    if (!canTransitionStatus(unit.status, input.status)) {
      throw new AppError(409, 'Esta transição de status não é permitida.')
    }

    if (unit.status === input.status) {
      return unit
    }

    const now = new Date()
    const result = await tx.productionUnit.updateMany({
      where: {
        id: unitId,
        productionBatchId: unit.productionBatchId,
        status: unit.status,
      },
      data: {
        status: input.status,
        completedAt: input.status === 'COMPLETED' ? now : null,
      },
    })

    if (result.count !== 1) {
      throw new AppError(409, 'A unidade foi alterada por outra operação.')
    }

    await tx.productionHistory.create({
      data: {
        productionUnitId: unitId,
        actor: 'ADMIN',
        adminId,
        action: 'STATUS_CHANGED',
        previousStatus: unit.status,
        newStatus: input.status,
        reason: input.reason ?? null,
      },
    })

    return tx.productionUnit.findUniqueOrThrow({
      where: { id: unitId },
      select: mutationUnitSelect,
    })
  })
}

export async function updateProductionUnitAllocation(
  unitId: string,
  adminId: string,
  input: UpdateProductionUnitAllocationInput,
) {
  return prisma.$transaction(async (tx) => {
    const unit = await getLockedOpenUnit(tx, unitId)

    if (unit.orderItemId === input.orderItemId) {
      return unit
    }

    if (unit.status === 'COMPLETED') {
      throw new AppError(
        409,
        'Não é possível realocar uma unidade já concluída.',
      )
    }

    if (input.orderItemId) {
      await tx.$queryRaw`
        SELECT "id"
        FROM "OrderItem"
        WHERE "id" = ${input.orderItemId}::uuid
        FOR UPDATE
      `
    }

    const targetOrderItem = input.orderItemId
      ? await tx.orderItem.findUnique({
          where: { id: input.orderItemId },
          select: {
            id: true,
            productId: true,
            selectedOption: true,
            quantity: true,
            order: {
              select: {
                status: true,
              },
            },
          },
        })
      : null

    if (input.orderItemId && !targetOrderItem) {
      throw new AppError(404, 'Item de pedido não encontrado.')
    }

    if (targetOrderItem) {
      if (
        targetOrderItem.productId !== unit.productionBatch.productId ||
        targetOrderItem.selectedOption !==
          unit.productionBatch.selectedOption
      ) {
        throw new AppError(
          409,
          'O item de destino não corresponde ao produto e à opção da unidade.',
        )
      }

      if (!['PAID', 'PROCESSING'].includes(targetOrderItem.order.status)) {
        throw new AppError(
          409,
          'Só é possível reservar unidades para pedidos pagos em processamento.',
        )
      }

      const currentAllocationCount = await tx.productionUnit.count({
        where: { orderItemId: targetOrderItem.id },
      })

      if (currentAllocationCount >= targetOrderItem.quantity) {
        throw new AppError(
          409,
          'O item do pedido já possui todas as unidades necessárias reservadas.',
        )
      }
    }

    const nextAllocationStatus = targetOrderItem ? 'RESERVED' : 'AVAILABLE'
    const result = await tx.productionUnit.updateMany({
      where: {
        id: unitId,
        productionBatchId: unit.productionBatchId,
        orderItemId: unit.orderItemId,
        allocationStatus: unit.allocationStatus,
      },
      data: {
        orderItemId: targetOrderItem?.id ?? null,
        allocationStatus: nextAllocationStatus,
      },
    })

    if (result.count !== 1) {
      throw new AppError(409, 'A unidade foi alterada por outra operação.')
    }

    await tx.productionHistory.create({
      data: {
        productionUnitId: unitId,
        actor: 'ADMIN',
        adminId,
        action: 'ALLOCATION_CHANGED',
        previousAllocationStatus: unit.allocationStatus,
        newAllocationStatus: nextAllocationStatus,
        previousOrderItemId: unit.orderItemId,
        newOrderItemId: targetOrderItem?.id ?? null,
        reason: input.reason ?? null,
      },
    })

    return tx.productionUnit.findUniqueOrThrow({
      where: { id: unitId },
      select: mutationUnitSelect,
    })
  })
}

export async function closeProductionBatch(batchId: string) {
  return prisma.$transaction(async (tx) => {
    const initialBatch = await tx.productionBatch.findUnique({
      where: { id: batchId },
      select: {
        id: true,
        productId: true,
        status: true,
      },
    })

    if (!initialBatch) {
      throw new AppError(404, 'Lote de produção não encontrado.')
    }

    if (initialBatch.status === 'OPEN') {
      await tx.$queryRaw`
        SELECT "id"
        FROM "Product"
        WHERE "id" = ${initialBatch.productId}::uuid
        FOR UPDATE
      `
    }

    const batch = await lockProductionBatch(tx, batchId)

    if (batch.status === 'CLOSED') {
      return batch
    }

    const incompleteUnits = await tx.productionUnit.count({
      where: {
        productionBatchId: batchId,
        status: { not: 'COMPLETED' },
      },
    })

    if (incompleteUnits > 0) {
      throw new AppError(
        409,
        'O lote só pode ser encerrado quando todas as unidades estiverem concluídas.',
      )
    }

    const result = await tx.productionBatch.updateMany({
      where: {
        id: batchId,
        status: 'OPEN',
      },
      data: {
        status: 'CLOSED',
        closedAt: new Date(),
      },
    })

    if (result.count !== 1) {
      throw new AppError(409, 'O lote foi alterado por outra operação.')
    }

    return tx.productionBatch.findUniqueOrThrow({
      where: { id: batchId },
    })
  })
}
