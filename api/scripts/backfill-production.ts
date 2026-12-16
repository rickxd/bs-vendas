import { prisma } from '../src/lib/prisma.js'
import { createProductionEntryForOrder } from '../src/services/production-entry.service.js'

const eligibleStatuses = ['PAID', 'PROCESSING'] as const

async function main() {
  const apply = process.argv.includes('--apply')

  const orders = await prisma.order.findMany({
    where: {
      status: { in: [...eligibleStatuses] },
      productionEntry: null,
    },
    select: {
      id: true,
      status: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'asc' },
  })

  const summary = {
    total: orders.length,
    processed: 0,
    skipped: 0,
    inconsistent: 0,
    errors: 0,
  }

  console.log(
    apply
      ? '\n===== EXECUÇÃO DO BACKFILL ====='
      : '\n===== SIMULAÇÃO DO BACKFILL =====',
  )

  for (const candidate of orders) {
    if (!apply) {
      summary.processed++
      console.log(`[PREVISTO] ${candidate.id} | ${candidate.status}`)
      continue
    }

    try {
      const result = await prisma.$transaction(async (tx) => {
        await tx.$queryRaw`
          SELECT "id"
          FROM "Order"
          WHERE "id" = ${candidate.id}::uuid
          FOR UPDATE
        `

        const order = await tx.order.findUnique({
          where: { id: candidate.id },
          select: {
            status: true,
            productionEntry: {
              select: { id: true },
            },
            payments: {
              where: { status: 'APPROVED' },
              select: { id: true },
              take: 1,
            },
          },
        })

        if (!order || order.productionEntry) {
          return 'SKIPPED'
        }

        if (
          !eligibleStatuses.includes(
            order.status as (typeof eligibleStatuses)[number],
          )
        ) {
          return 'SKIPPED'
        }

        if (order.payments.length === 0) {
          return 'INCONSISTENT'
        }

        const created = await createProductionEntryForOrder(
          tx,
          candidate.id,
          async (productId) => {
            await tx.$queryRaw`
              SELECT "id"
              FROM "Product"
              WHERE "id" = ${productId}::uuid
              FOR UPDATE
            `
          },
        )

        return created ? 'PROCESSED' : 'SKIPPED'
      })

      if (result === 'PROCESSED') {
        summary.processed++
        console.log(`[PROCESSADO] ${candidate.id}`)
      } else if (result === 'INCONSISTENT') {
        summary.inconsistent++
        console.log(`[REVISAR] ${candidate.id} | Sem pagamento aprovado`)
      } else {
        summary.skipped++
        console.log(
          `[IGNORADO] ${candidate.id} | Já processado ou não elegível`,
        )
      }
    } catch (error) {
      summary.errors++
      console.error(`[ERRO] ${candidate.id}:`, error)
    }
  }

  console.log('\n===== RESUMO DO BACKFILL =====')
  console.log(`Pedidos encontrados: ${summary.total}`)
  console.log(`Processados: ${summary.processed}`)
  console.log(`Ignorados: ${summary.skipped}`)
  console.log(`Inconsistentes: ${summary.inconsistent}`)
  console.log(`Erros: ${summary.errors}`)
  console.log(
    `Modo: ${apply ? 'EXECUÇÃO REAL' : 'SIMULAÇÃO (nenhuma alteração)'}`,
  )
}

main()
  .catch((error) => {
    console.error('Erro no backfill de produção:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
