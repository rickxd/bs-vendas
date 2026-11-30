const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

export class ApiError extends Error {
  public readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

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
    credentials: options?.credentials ?? 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  })

  if (!response.ok) {
    throw new ApiError(response.status, await getErrorMessage(response))
  }

  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}
