import { prisma } from '../lib/prisma.js'
import {
  claimNextRedeWebhookEvent,
  processRedeWebhookEvent,
  recoverAbandonedRedeWebhookEvents,
  retryRedeWebhookEvent,
} from '../services/rede/rede-webhook.service.js'

const POLLING_INTERVAL = 5_000

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds)
  })
}

let isRunning = true

export async function runRedeWebhookWorker() {
  console.log('Worker de notificações da Rede iniciado.')

  while (isRunning) {
    try {
      await recoverAbandonedRedeWebhookEvents()

      const event = await claimNextRedeWebhookEvent()

      if (!event) {
        await wait(POLLING_INTERVAL)
        continue
      }

      try {
        await processRedeWebhookEvent(event.id)
      } catch (error) {
        console.error(`Erro ao processar notificação ${event.id}:`, error)

        await retryRedeWebhookEvent(event.id, event.attempts, error)
      }
    } catch (error) {
      console.error('Erro na execução do worker da Rede:', error)

      await wait(POLLING_INTERVAL)
    }
  }
}

function shutdown() {
  console.log('Encerrando worker da Rede...')
  isRunning = false
}

process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)

void runRedeWebhookWorker()
  .catch((error) => {
    console.error('Falha inesperada no worker da Rede:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    try {
      await prisma.$disconnect()
      console.log('Conexão com o banco de dados encerrada.')
    } catch (error) {
      console.error('Erro ao encerrar conexão com o banco:', error)
      process.exitCode = 1
    }
  })
