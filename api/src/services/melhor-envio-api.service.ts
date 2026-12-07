import {
  getValidMelhorEnvioAccessToken,
  getRenewedMelhorEnvioAccessToken,
} from './melhor-envio-credentials.service.js'

interface MelhorEnvioRequestOptions {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
}

export async function melhorEnvioRequest<T>(
  path: string,
  options: MelhorEnvioRequestOptions,
): Promise<T> {
  const accessToken = await getValidMelhorEnvioAccessToken()

  const apiUrl = process.env.MELHOR_ENVIO_API_URL
  const userAgent = process.env.MELHOR_ENVIO_USER_AGENT

  if (!apiUrl || !userAgent) {
    throw new Error('Configurações da API do Melhor Envio não encontradas.')
  }

  const executeRequest = (token: string) => {
    return fetch(`${apiUrl}${path}`, {
      method: options.method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'User-Agent': userAgent,
      },
      ...(options.body !== undefined
        ? { body: JSON.stringify(options.body) }
        : {}),
    })
  }

  let response = await executeRequest(accessToken)

  if (response.status === 401) {
    const renewedAccessToken =
      await getRenewedMelhorEnvioAccessToken(accessToken)

    response = await executeRequest(renewedAccessToken)
  }

  if (response.status === 401) {
    throw new Error(
      'O Melhor Envio recusou a autenticação mesmo após a renovação do token.',
    )
  }

  const data: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    console.error('Erro na requisição ao Melhor Envio:', response.status)

    throw new Error('Não foi possível concluir a requisição ao Melhor Envio.')
  }

  return data as T
}
