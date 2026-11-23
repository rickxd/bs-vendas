import { getRedeAccessToken } from './rede-auth.service.js'

interface RedeRequestOptions {
  method: 'GET' | 'POST' | 'PUT'
  body?: unknown
}

export async function redeRequest<T>(
  path: string,
  options: RedeRequestOptions,
): Promise<T> {
  const baseUrl = process.env.REDE_BASE_URL

  if (!baseUrl) {
    throw new Error('REDE_BASE_URL não foi configurada.')
  }

  const accessToken = await getRedeAccessToken()

  const response = await fetch(`${baseUrl}${path}`, {
    method: options.method,
    signal: AbortSignal.timeout(30_000),
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    ...(options.body !== undefined && {
      body: JSON.stringify(options.body),
    }),
  })

  const responseText = await response.text()

  let responseData: unknown = null

  if (responseText) {
    try {
      responseData = JSON.parse(responseText)
    } catch {
      throw new Error('A Rede retornou uma resposta em formato inválido.')
    }
  }

  if (!response.ok) {
    console.error('Erro retornado pela Rede:', {
      status: response.status,
      response: responseData,
    })

    throw new Error(`A requisição à Rede falhou (HTTP ${response.status}).`)
  }

  return responseData as T
}
