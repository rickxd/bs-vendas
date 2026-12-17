import { getCorreiosToken } from './correios-token.service.js'

interface CorreiosRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
}

export async function correiosRequest<T>(
  endpoint: string,
  options: CorreiosRequestOptions = {},
): Promise<T> {
  const baseUrl = process.env.CORREIOS_BASE_URL

  if (!baseUrl) {
    throw new Error('CORREIOS_BASE_URL não configurada.')
  }

  const token = await getCorreiosToken()

  const { method = 'GET', body } = options

  const response = await fetch(`${baseUrl.replace(/\/$/, '')}${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  })

  if (!response.ok) {
    const errorBody = await response.text()

    throw new Error(
      `Erro na API dos Correios (${response.status}): ${errorBody}`,
    )
  }

  return (await response.json()) as T
}
