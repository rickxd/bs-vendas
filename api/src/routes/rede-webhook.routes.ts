import { Router } from 'express'
import { receiveRedeWebhook } from '../controllers/rede-webhook.controller.js'
import { redeWebhookAuth } from '../middlewares/rede-webhook-auth.js'

const router = Router()

router.post('/pix', redeWebhookAuth, receiveRedeWebhook)

export default router
