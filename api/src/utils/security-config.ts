function parseHttpUrl(value: string, settingName: string): URL {
  let url: URL

  try {
    url = new URL(value)
  } catch {
    throw new Error(`${settingName} deve ser uma URL absoluta válida.`)
  }

  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error(`${settingName} deve ser uma URL HTTP(S) sem credenciais.`)
  }

  return url
}

export function getFrontendOrigin(
  configuredOrigin = process.env.FRONTEND_ORIGIN,
  nodeEnv = process.env.NODE_ENV,
): string {
  if (!configuredOrigin) {
    if (nodeEnv === 'production') {
      throw new Error('FRONTEND_ORIGIN precisa ser configurada em produção.')
    }

    return 'http://localhost:5173'
  }

  const url = parseHttpUrl(configuredOrigin, 'FRONTEND_ORIGIN')

  if (url.origin !== configuredOrigin) {
    throw new Error(
      'FRONTEND_ORIGIN deve conter somente a origem, sem caminho ou barra final.',
    )
  }

  if (nodeEnv === 'production' && url.protocol !== 'https:') {
    throw new Error('FRONTEND_ORIGIN deve usar HTTPS em produção.')
  }

  return configuredOrigin
}

function getRedeUrl(
  configuredUrl = process.env.REDE_BASE_URL,
  settingName = 'REDE_BASE_URL',
  nodeEnv = process.env.NODE_ENV,
): string {
  if (!configuredUrl) {
    throw new Error(`${settingName} não foi configurada.`)
  }

  const url = parseHttpUrl(configuredUrl, settingName)

  if (nodeEnv === 'production' && url.protocol !== 'https:') {
    throw new Error(`${settingName} deve usar HTTPS em produção.`)
  }

  return configuredUrl
}

export function getRedeBaseUrl(
  configuredUrl = process.env.REDE_BASE_URL,
  nodeEnv = process.env.NODE_ENV,
): string {
  return getRedeUrl(configuredUrl, 'REDE_BASE_URL', nodeEnv)
}

export function getRedeTokenUrl(
  configuredUrl = process.env.REDE_TOKEN_URL,
  nodeEnv = process.env.NODE_ENV,
): string {
  return getRedeUrl(configuredUrl, 'REDE_TOKEN_URL', nodeEnv)
}
