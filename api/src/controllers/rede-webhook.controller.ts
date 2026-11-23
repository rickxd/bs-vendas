import type { NextFunction, Request, Response } from 'express'
import { redePixWebhookSchema } from '../schemas/rede-webhook.schema.js'
import { registerRedeWebhookEvent } from '../services/rede/rede-webhook.service.js'

export async function receiveRedeWebhook(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    console.log('Payload recebido da Rede:', JSON.stringify(req.body, null, 2))
    console.log('Request-ID recebido:', req.headers['request-id'])
    console.log('Content-Type recebido:', req.headers['content-type'])
    const data = redePixWebhookSchema.parse(req.body)

    await registerRedeWebhookEvent(data)

    res.status(200).json({
      message: 'Notificação recebida com sucesso.',
    })
  } catch (error) {
    next(error)
  }
}
