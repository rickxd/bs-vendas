interface CorreiosTokenResponse {
  token: string
  expiraEm: string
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
  const contractNumber = process.env.CORREIOS_CONTRACT_NUMBER
  const drValue = process.env.CORREIOS_DR

  if (!baseUrl || !contractNumber || !drValue) {
    throw new Error('Configurações de autenticação dos Correios ausentes.')
  }

  const dr = Number(drValue)

  if (!Number.isInteger(dr) || dr <= 0) {
    throw new Error('CORREIOS_DR inválido.')
  }

  const response = await fetch(
    `${baseUrl.replace(/\/$/, '')}/v1/autentica/contrato`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        numero: contractNumber,
        dr,
      }),
    },
  )

  if (!response.ok) {
    throw new Error(
      `Falha na autenticação dos Correios: HTTP ${response.status}.`,
    )
  }

  const data = (await response.json()) as CorreiosTokenResponse

  if (!data.token || !data.expiraEm) {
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
