const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

async function getErrorMessage(response: Response): Promise<string> {
  const responseText = await response.text()
  if (!responseText) return `Erro na requisição: ${response.status}`

  let payload: unknown
  try {
    payload = JSON.parse(responseText)
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error
    return `Erro na requisição: ${response.status}`
  }

  if (!isRecord(payload) || typeof payload.message !== 'string') {
    return `Erro na requisição: ${response.status}`
  }

  const validationDetails =
    Array.isArray(payload.errors) &&
    payload.errors.flatMap((issue) => {
      if (!isRecord(issue) || typeof issue.message !== 'string') return []
      return [
        typeof issue.path === 'string' && issue.path.length > 0
          ? `${issue.path}: ${issue.message}`
          : issue.message,
      ]
    })

  return validationDetails && validationDetails.length > 0
    ? `${payload.message} ${validationDetails.join(' ')}`
    : payload.message
}

export async function apiFetch<T>(
  endpoint: string,
  options?: RequestInit,
): Promise<T> {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  })

  if (!response.ok) {
    throw new Error(await getErrorMessage(response))
  }

  return response.json() as Promise<T>
}
