import { Router } from 'express'

import { saveMelhorEnvioCredentials } from '../services/melhor-envio-credentials.service.js'
import {
  createMelhorEnvioAuthorizationUrl,
  exchangeMelhorEnvioCode,
  validateMelhorEnvioState,
} from '../services/melhor-envio.service.js'

const melhorEnvioRoutes = Router()

melhorEnvioRoutes.get('/authorize', (_req, res) => {
  const authorizationUrl = createMelhorEnvioAuthorizationUrl()

  res.redirect(authorizationUrl)
})

melhorEnvioRoutes.get('/callback', async (req, res) => {
  try {
    const { code, state, error } = req.query

    // Verifica se o usuário recusou ou cancelou a autorização
    if (error) {
      return res.status(400).json({
        message: 'A autorização do Melhor Envio não foi concluída.',
      })
    }

    // Verifica os parâmetros obrigatórios
    if (typeof code !== 'string' || typeof state !== 'string') {
      return res.status(400).json({
        message: 'Parâmetros de autorização inválidos.',
      })
    }

    // Valida o state para evitar ataques CSRF
    if (!validateMelhorEnvioState(state)) {
      return res.status(400).json({
        message: 'Solicitação de autorização inválida ou expirada.',
      })
    }

    // Troca o código OAuth pelos tokens
    const tokens = await exchangeMelhorEnvioCode(code)

    // Salva as credenciais criptografadas no banco
    const credentials = await saveMelhorEnvioCredentials({
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresIn: tokens.expires_in,
    })

    console.log(
      'Integração com Melhor Envio autorizada. Expiração:',
      credentials.expiresAt,
    )

    return res.json({
      message: 'Integração com Melhor Envio autorizada com sucesso!',
    })
  } catch (error) {
    console.error(
      'Erro ao concluir autorização do Melhor Envio:',
      error instanceof Error ? error.message : 'Erro desconhecido.',
    )

    return res.status(500).json({
      message: 'Não foi possível concluir a integração com Melhor Envio.',
    })
  }
})

export default melhorEnvioRoutes
