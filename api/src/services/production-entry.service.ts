import { randomUUID } from 'node:crypto'
import { AppError } from '../utils/app-error.js'

interface ProductionOrderItem {
  id: string
  productId: string
  productName: string
  quantity: number
  selectedOption: string | null
}

interface ProductionUnitData {
  id: string
  productionBatchId: string
  orderItemId: string
  productName: string
  selectedOption: string | null
  origin: 'ORDER_DEMAND'
  status: 'PENDING'
  allocationStatus: 'RESERVED'
  updatedAt: Date
}

type ProductionHistoryData =
  | {
      id: string
      productionUnitId: string
      actor: 'SYSTEM'
      adminId: null
      action: 'CREATED'
      newStatus: 'PENDING'
      newAllocationStatus: 'RESERVED'
      newOrderItemId: string
    }
  | {
      id: string
      productionUnitId: string
      actor: 'SYSTEM'
      adminId: null
      action: 'ALLOCATION_CHANGED'
      previousAllocationStatus: 'AVAILABLE'
      newAllocationStatus: 'RESERVED'
      previousOrderItemId: null
      newOrderItemId: string
    }

export interface ProductionEntryTransaction {
  productionOrderEntry: {
    createMany(args: {
      data: { orderId: string }[]
      skipDuplicates: true
    }): Promise<{ count: number }>
  }
  orderItem: {
    findMany(args: {
      where: { orderId: string }
      select: {
        id: true
        productId: true
        productName: true
        quantity: true
        selectedOption: true
      }
    }): Promise<ProductionOrderItem[]>
  }
  productionBatch: {
    findFirst(args: {
      where: {
        productId: string
        selectedOption: string | null
        status: 'OPEN'
      }
      select: { id: true }
    }): Promise<{ id: string } | null>
    create(args: {
      data: {
        productId: string
        productName: string
        selectedOption: string | null
      }
      select: { id: true }
    }): Promise<{ id: string }>
  }
  productionUnit: {
    createMany(args: { data: ProductionUnitData[] }): Promise<{ count: number }>

    findMany(args: {
      where: {
        productionBatch: {
          productId: string
          selectedOption: string | null
        }
        allocationStatus: 'AVAILABLE'
        orderItemId: null
      }
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }]
      take: number
      select: { id: true }
    }): Promise<{ id: string }[]>

    updateMany(args: {
      where: {
        id: { in: string[] }
        allocationStatus: 'AVAILABLE'
        orderItemId: null
      }
      data: {
        allocationStatus: 'RESERVED'
        orderItemId: string
      }
    }): Promise<{ count: number }>
  }
  productionHistory: {
    createMany(args: {
      data: ProductionHistoryData[]
    }): Promise<{ count: number }>
  }

  $queryRaw: <T = unknown>(
    query: TemplateStringsArray,
    ...values: unknown[]
  ) => Promise<T>
}

async function lockAvailableProductionUnits(
  tx: ProductionEntryTransaction,
  productId: string,
  selectedOption: string | null,
  quantity: number,
): Promise<void> {
  await tx.$queryRaw`
    SELECT pu."id"
    FROM "ProductionUnit" pu
    INNER JOIN "ProductionBatch" pb
      ON pb."id" = pu."productionBatchId"
    WHERE pb."productId" = ${productId}::uuid
      AND pb."selectedOption" IS NOT DISTINCT FROM ${selectedOption}
      AND pu."allocationStatus" = 'AVAILABLE'
      AND pu."orderItemId" IS NULL
    ORDER BY pu."createdAt" ASC, pu."id" ASC
    LIMIT ${quantity}
    FOR UPDATE OF pu
  `
}

export async function createProductionEntryForOrder(
  tx: ProductionEntryTransaction,
  orderId: string,
  lockProduct: (productId: string) => Promise<void>,
): Promise<boolean> {
  const entry = await tx.productionOrderEntry.createMany({
    data: [{ orderId }],
    skipDuplicates: true,
  })

  if (entry.count === 0) {
    return false
  }

  const items = await tx.orderItem.findMany({
    where: { orderId },
    select: {
      id: true,
      productId: true,
      productName: true,
      quantity: true,
      selectedOption: true,
    },
  })

  if (
    items.length === 0 ||
    items.some((item) => !Number.isInteger(item.quantity) || item.quantity <= 0)
  ) {
    throw new AppError(
      409,
      'O pedido não possui itens válidos para iniciar a produção.',
    )
  }

  const groups = new Map<
    string,
    {
      productId: string
      productName: string
      selectedOption: string | null
      items: ProductionOrderItem[]
    }
  >()

  for (const item of items) {
    const selectedOption = item.selectedOption?.trim() || null
    const key = JSON.stringify([item.productId, selectedOption])
    const group = groups.get(key)

    if (group) {
      group.items.push(item)
    } else {
      groups.set(key, {
        productId: item.productId,
        productName: item.productName,
        selectedOption: selectedOption,
        items: [item],
      })
    }
  }

  const orderedGroups = [...groups.values()].sort((left, right) => {
    const productOrder = left.productId.localeCompare(right.productId)
    return (
      productOrder ||
      (left.selectedOption ?? '').localeCompare(right.selectedOption ?? '')
    )
  })
  const productIds = [...new Set(orderedGroups.map((group) => group.productId))]

  for (const productId of productIds) {
    await lockProduct(productId)
  }

  const units: ProductionUnitData[] = []
  const history: ProductionHistoryData[] = []

  for (const group of orderedGroups) {
    const existingBatch = await tx.productionBatch.findFirst({
      where: {
        productId: group.productId,
        selectedOption: group.selectedOption,
        status: 'OPEN',
      },
      select: { id: true },
    })
    const batch =
      existingBatch ??
      (await tx.productionBatch.create({
        data: {
          productId: group.productId,
          productName: group.productName,
          selectedOption: group.selectedOption,
        },
        select: { id: true },
      }))

    for (const item of group.items) {
      await lockAvailableProductionUnits(
        tx,
        group.productId,
        group.selectedOption,
        item.quantity,
      )
      const availableUnits = await tx.productionUnit.findMany({
        where: {
          productionBatch: {
            productId: group.productId,
            selectedOption: group.selectedOption,
          },
          allocationStatus: 'AVAILABLE',
          orderItemId: null,
        },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        take: item.quantity,
        select: { id: true },
      })

      if (availableUnits.length > 0) {
        const unitIds = availableUnits.map((unit) => unit.id)

        const reservation = await tx.productionUnit.updateMany({
          where: {
            id: { in: unitIds },
            allocationStatus: 'AVAILABLE',
            orderItemId: null,
          },
          data: {
            allocationStatus: 'RESERVED',
            orderItemId: item.id,
          },
        })

        if (reservation.count !== unitIds.length) {
          throw new AppError(
            409,
            'Não foi possível reservar todas as unidades excedentes.',
          )
        }

        for (const unit of availableUnits) {
          history.push({
            id: randomUUID(),
            productionUnitId: unit.id,
            actor: 'SYSTEM',
            adminId: null,
            action: 'ALLOCATION_CHANGED',
            previousAllocationStatus: 'AVAILABLE',
            newAllocationStatus: 'RESERVED',
            previousOrderItemId: null,
            newOrderItemId: item.id,
          })
        }
      }

      const remainingQuantity = item.quantity - availableUnits.length

      for (let index = 0; index < remainingQuantity; index += 1) {
        const unitId = randomUUID()

        units.push({
          id: unitId,
          productionBatchId: batch.id,
          orderItemId: item.id,
          productName: item.productName,
          selectedOption: group.selectedOption,
          origin: 'ORDER_DEMAND',
          status: 'PENDING',
          allocationStatus: 'RESERVED',
          updatedAt: new Date(),
        })
        history.push({
          id: randomUUID(),
          productionUnitId: unitId,
          actor: 'SYSTEM',
          adminId: null,
          action: 'CREATED',
          newStatus: 'PENDING',
          newAllocationStatus: 'RESERVED',
          newOrderItemId: item.id,
        })
      }
    }
  }

  if (units.length > 0) {
    await tx.productionUnit.createMany({ data: units })
  }

  if (history.length > 0) {
    await tx.productionHistory.createMany({ data: history })
  }

  return true
}
