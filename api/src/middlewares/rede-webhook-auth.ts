import type { RequestHandler } from 'express'

export const redeWebhookAuth: RequestHandler = (req, res, next) => {
  const webhookToken = process.env.REDE_WEBHOOK_TOKEN

  if (!webhookToken) {
    console.error('REDE_WEBHOOK_TOKEN não foi configurado.')

    res.status(500).json({
      message: 'Configuração interna inválida.',
    })
    return
  }

  const authorization = req.headers.authorization

  if (authorization !== `Bearer ${webhookToken}`) {
    res.status(401).json({
      message: 'Não autorizado.',
    })
    return
  }

  next()
}
