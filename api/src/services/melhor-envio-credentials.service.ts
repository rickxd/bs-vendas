import { prisma } from '../lib/prisma.js'
import { decryptToken, encryptToken } from './melhor-envio-crypto.service.js'
import { refreshMelhorEnvioToken } from './melhor-envio.service.js'

const MELHOR_ENVIO_CREDENTIAL_ID = '00000000-0000-4000-8000-000000000001'

interface MelhorEnvioCredentialsInput {
  accessToken: string
  refreshToken: string
  expiresIn: number
}

export async function saveMelhorEnvioCredentials({
  accessToken,
  refreshToken,
  expiresIn,
}: MelhorEnvioCredentialsInput) {
  if (
    !accessToken ||
    !refreshToken ||
    !Number.isSafeInteger(expiresIn) ||
    expiresIn <= 0
  ) {
    throw new Error('Credenciais do Melhor Envio inválidas.')
  }

  const encryptedAccessToken = encryptToken(accessToken)
  const encryptedRefreshToken = encryptToken(refreshToken)

  const expiresAt = new Date(Date.now() + expiresIn * 1000)

  return prisma.melhorEnvioCredential.upsert({
    where: {
      id: MELHOR_ENVIO_CREDENTIAL_ID,
    },
    create: {
      id: MELHOR_ENVIO_CREDENTIAL_ID,
      accessToken: encryptedAccessToken,
      refreshToken: encryptedRefreshToken,
      expiresAt,
    },
    update: {
      accessToken: encryptedAccessToken,
      refreshToken: encryptedRefreshToken,
      expiresAt,
    },
    select: {
      id: true,
      expiresAt: true,
      updatedAt: true,
    },
  })
}

export async function getMelhorEnvioCredentials() {
  const credentials = await prisma.melhorEnvioCredential.findUnique({
    where: {
      id: MELHOR_ENVIO_CREDENTIAL_ID,
    },
  })

  if (!credentials) {
    return null
  }

  return {
    accessToken: decryptToken(credentials.accessToken),
    refreshToken: decryptToken(credentials.refreshToken),
    expiresAt: credentials.expiresAt,
  }
}

async function renewMelhorEnvioCredentials() {
  const credentials = await getMelhorEnvioCredentials()

  if (!credentials) {
    throw new Error('Credenciais do Melhor Envio não encontradas.')
  }

  // Solicita novos tokens usando o refresh token atual
  const tokens = await refreshMelhorEnvioToken(credentials.refreshToken)

  // Criptografa os novos tokens
  const encryptedAccessToken = encryptToken(tokens.access_token)
  const encryptedRefreshToken = encryptToken(tokens.refresh_token)

  const expiresAt = new Date(Date.now() + tokens.expires_in * 1000)

  // Atualiza os dois tokens no mesmo registro
  return prisma.melhorEnvioCredential.update({
    where: {
      id: MELHOR_ENVIO_CREDENTIAL_ID,
    },
    data: {
      accessToken: encryptedAccessToken,
      refreshToken: encryptedRefreshToken,
      expiresAt,
    },
    select: {
      id: true,
      expiresAt: true,
      updatedAt: true,
    },
  })
}

export async function getRenewedMelhorEnvioAccessToken(
  rejectedAccessToken?: string,
): Promise<string> {
  if (!renewalPromise) {
    renewalPromise = (async () => {
      const currentCredentials = await getMelhorEnvioCredentials()

      if (!currentCredentials) {
        throw new Error('Credenciais do Melhor Envio não encontradas.')
      }

      if (
        rejectedAccessToken &&
        currentCredentials.accessToken !== rejectedAccessToken
      ) {
        return currentCredentials.accessToken
      }

      await renewMelhorEnvioCredentials()

      const renewedCredentials = await getMelhorEnvioCredentials()

      if (!renewedCredentials) {
        throw new Error('Não foi possível recuperar as credenciais renovadas.')
      }

      return renewedCredentials.accessToken
    })().finally(() => {
      renewalPromise = null
    })
  }

  return renewalPromise
}

// Compartilha uma única renovação entre as chamadas
// realizadas nesta instância do backend.
let renewalPromise: Promise<string> | null = null

export async function getValidMelhorEnvioAccessToken(): Promise<string> {
  const credentials = await getMelhorEnvioCredentials()

  if (!credentials) {
    throw new Error('Credenciais do Melhor Envio não encontradas.')
  }

  // Renova quando faltarem 5 minutos ou menos
  const renewalThreshold = 5 * 60 * 1000

  const tokenIsValid =
    credentials.expiresAt.getTime() > Date.now() + renewalThreshold

  if (tokenIsValid) {
    return credentials.accessToken
  }

  // Se já existe uma renovação em andamento,
  // reutiliza a mesma Promise.
  return getRenewedMelhorEnvioAccessToken(credentials.accessToken)
}
