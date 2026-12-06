import { getRedeTokenUrl } from '../../utils/security-config.js'

interface RedeTokenResponse {
  access_token: string
  token_type: string
  expires_in: number
}

let cachedToken: string | null = null
let tokenExpiresAt = 0

export async function getRedeAccessToken(): Promise<string> {
  // Reutiliza o token enquanto ele estiver válido.
  // A margem de 60 segundos evita utilizar um token prestes a expirar.
  if (cachedToken && Date.now() < tokenExpiresAt - 60_000) {
    return cachedToken
  }

  const clientId = process.env.REDE_CLIENT_ID
  const clientSecret = process.env.REDE_CLIENT_SECRET
  const tokenUrl = getRedeTokenUrl()

  if (!clientId || !clientSecret) {
    throw new Error('As configurações da Rede não foram definidas.')
  }

  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString(
    'base64',
  )

  const body = new URLSearchParams({
    grant_type: 'client_credentials',
  })

  const response = await fetch(tokenUrl, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  })

  if (!response.ok) {
    throw new Error(`Erro ao autenticar na Rede: HTTP ${response.status}.`)
  }

  const data = (await response.json()) as RedeTokenResponse

  if (!data.access_token || !data.expires_in) {
    throw new Error('A Rede retornou uma resposta de autenticação inválida.')
  }

  cachedToken = data.access_token
  tokenExpiresAt = Date.now() + data.expires_in * 1000

  return cachedToken
}
