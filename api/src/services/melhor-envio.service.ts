import { randomBytes } from 'node:crypto'

export interface MelhorEnvioTokenResponse {
  access_token: string
  refresh_token: string
  expires_in: number
  token_type?: string
  scope?: string
}

export function getMelhorEnvioConfig() {
  const clientId = process.env.MELHOR_ENVIO_CLIENT_ID
  const clientSecret = process.env.MELHOR_ENVIO_CLIENT_SECRET
  const redirectUri = process.env.MELHOR_ENVIO_REDIRECT_URI
  const apiUrl = process.env.MELHOR_ENVIO_API_URL

  if (!clientId || !clientSecret || !redirectUri || !apiUrl) {
    throw new Error(
      'Configurações do Melhor Envio não encontradas no ambiente.',
    )
  }

  return {
    clientId,
    clientSecret,
    redirectUri,
    apiUrl,
  }
}

// Estados temporários das solicitações OAuth
const pendingStates = new Map<string, number>()

export function createMelhorEnvioAuthorizationUrl() {
  const config = getMelhorEnvioConfig()

  const state = randomBytes(32).toString('hex')

  // Validade de 10 minutos
  pendingStates.set(state, Date.now() + 10 * 60 * 1000)

  const authorizationUrl = new URL('/oauth/authorize', config.apiUrl)

  authorizationUrl.searchParams.set('client_id', config.clientId)
  authorizationUrl.searchParams.set('redirect_uri', config.redirectUri)
  authorizationUrl.searchParams.set('response_type', 'code')
  authorizationUrl.searchParams.set('state', state)
  authorizationUrl.searchParams.set('scope', 'shipping-calculate')

  return authorizationUrl.toString()
}

export function validateMelhorEnvioState(state: string): boolean {
  const expiration = pendingStates.get(state)

  pendingStates.delete(state)

  return expiration !== undefined && expiration > Date.now()
}

export async function exchangeMelhorEnvioCode(
  code: string,
): Promise<MelhorEnvioTokenResponse> {
  const config = getMelhorEnvioConfig()
  const userAgent = process.env.MELHOR_ENVIO_USER_AGENT

  if (!userAgent) {
    throw new Error('User-Agent do Melhor Envio não configurado.')
  }

  const response = await fetch(`${config.apiUrl}/oauth/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'User-Agent': userAgent,
    },
    body: JSON.stringify({
      grant_type: 'authorization_code',
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: config.redirectUri,
      code,
    }),
  })

  const data: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    console.error('Erro na autorização do Melhor Envio:', response.status)

    throw new Error('Não foi possível obter os tokens do Melhor Envio.')
  }

  if (
    typeof data !== 'object' ||
    data === null ||
    !('access_token' in data) ||
    !('refresh_token' in data) ||
    !('expires_in' in data) ||
    typeof data.access_token !== 'string' ||
    !data.access_token ||
    typeof data.refresh_token !== 'string' ||
    !data.refresh_token ||
    typeof data.expires_in !== 'number' ||
    !Number.isSafeInteger(data.expires_in) ||
    data.expires_in <= 0
  ) {
    throw new Error('Resposta de autorização do Melhor Envio inválida.')
  }

  return data as MelhorEnvioTokenResponse
}

export async function refreshMelhorEnvioToken(
  refreshToken: string,
): Promise<MelhorEnvioTokenResponse> {
  const config = getMelhorEnvioConfig()
  const userAgent = process.env.MELHOR_ENVIO_USER_AGENT

  if (!userAgent) {
    throw new Error('User-Agent do Melhor Envio não configurado.')
  }

  if (!refreshToken) {
    throw new Error('Refresh token do Melhor Envio não informado.')
  }

  const response = await fetch(`${config.apiUrl}/oauth/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'User-Agent': userAgent,
    },
    body: JSON.stringify({
      grant_type: 'refresh_token',
      client_id: config.clientId,
      client_secret: config.clientSecret,
      refresh_token: refreshToken,
    }),
  })

  const data: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    console.error(
      'Erro na renovação do token do Melhor Envio:',
      response.status,
    )

    throw new Error('Não foi possível renovar os tokens do Melhor Envio.')
  }

  if (
    typeof data !== 'object' ||
    data === null ||
    !('access_token' in data) ||
    !('refresh_token' in data) ||
    !('expires_in' in data) ||
    typeof data.access_token !== 'string' ||
    !data.access_token ||
    typeof data.refresh_token !== 'string' ||
    !data.refresh_token ||
    typeof data.expires_in !== 'number' ||
    !Number.isSafeInteger(data.expires_in) ||
    data.expires_in <= 0
  ) {
    throw new Error('Resposta de renovação do Melhor Envio inválida.')
  }

  return data as MelhorEnvioTokenResponse
}
