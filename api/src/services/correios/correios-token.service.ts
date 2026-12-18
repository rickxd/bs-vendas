interface CorreiosTokenResponse {
  ambiente: string
  id: string
  ip: string
  perfil: string
  cnpj: string
  emissao: string
  expiraEm: string
  zoneOffset: string
  token: string
}

interface CachedToken {
  value: string
  expiresAt: number
}

const TOKEN_REFRESH_MARGIN_MS = 5 * 60 * 1000

let cachedToken: CachedToken | null = null
let tokenRequest: Promise<string> | null = null

export async function getCorreiosToken(): Promise<string> {
  const now = Date.now()

  if (cachedToken && cachedToken.expiresAt - now > TOKEN_REFRESH_MARGIN_MS) {
    return cachedToken.value
  }

  if (tokenRequest) {
    return tokenRequest
  }

  tokenRequest = requestCorreiosToken()

  try {
    return await tokenRequest
  } finally {
    tokenRequest = null
  }
}

async function requestCorreiosToken(): Promise<string> {
  const baseUrl = process.env.CORREIOS_BASE_URL
  const username = process.env.CORREIOS_USERNAME
  const accessCode = process.env.CORREIOS_ACCESS_CODE

  if (!baseUrl || !username || !accessCode) {
    throw new Error('Configurações de autenticação dos Correios ausentes.')
  }

  const credentials = Buffer.from(`${username}:${accessCode}`).toString(
    'base64',
  )

  const response = await fetch(`${baseUrl}/token/v1/autentica`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
    },
  })

  if (!response.ok) {
    const errorBody = await response.text()
    throw new Error(
      `Falha na autenticação dos Correios: HTTP ${response.status}. Resposta: ${errorBody}`,
    )
  }

  const data = (await response.json()) as CorreiosTokenResponse

  if (!data.token || !data.expiraEm || !data.zoneOffset) {
    throw new Error('Resposta de autenticação dos Correios inválida.')
  }

  const expiresAt = new Date(data.expiraEm).getTime()

  if (!Number.isFinite(expiresAt)) {
    throw new Error('Data de expiração do token dos Correios inválida.')
  }

  cachedToken = {
    value: data.token,
    expiresAt,
  }

  return data.token
}

export function invalidateCorreiosToken(token: string): void {
  if (cachedToken?.value === token) {
    cachedToken = null
  }
}
