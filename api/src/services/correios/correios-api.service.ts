import {
  getCorreiosToken,
  invalidateCorreiosToken,
} from './correios-token.service.js'

interface CorreiosRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
}

async function executeRequest(
  url: string,
  token: string,
  method: string,
  body: unknown,
): Promise<Response> {
  return fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(30_000),
  })
}

export async function correiosRequest<T>(
  endpoint: string,
  options: CorreiosRequestOptions = {},
): Promise<T> {
  const baseUrl = process.env.CORREIOS_BASE_URL

  if (!baseUrl) {
    throw new Error('CORREIOS_BASE_URL não configurada.')
  }

  const normalizedBaseUrl = baseUrl.replace(/\/+$/, '')
  const normalizedEndpoint = endpoint.startsWith('/')
    ? endpoint
    : `/${endpoint}`

  const url = `${normalizedBaseUrl}${normalizedEndpoint}`
  const { method = 'GET', body } = options

  let token = await getCorreiosToken()
  let response = await executeRequest(url, token, method, body)

  if (response.status === 401) {
    invalidateCorreiosToken(token)

    token = await getCorreiosToken()
    response = await executeRequest(url, token, method, body)
  }

  const responseBody = await response.text()

  if (!response.ok) {
    throw new Error(`Erro na API dos Correios (${response.status}).`)
  }

  if (!responseBody) {
    return undefined as T
  }

  try {
    return JSON.parse(responseBody) as T
  } catch {
    throw new Error('Resposta inválida da API dos Correios.')
  }
}
