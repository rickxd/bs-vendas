import { Router } from 'express'
import { createMelhorEnvioAuthorizationUrl } from '../services/melhor-envio.service.js'

const melhorEnvioRoutes = Router()

melhorEnvioRoutes.get('/authorize', (_req, res) => {
  const authorizationUrl = createMelhorEnvioAuthorizationUrl()

  res.redirect(authorizationUrl)
})

melhorEnvioRoutes.get('/callback', (req, res) => {
  res.json({
    message: 'Callback do Melhor Envio acessível!',
  })
})

export default melhorEnvioRoutes
