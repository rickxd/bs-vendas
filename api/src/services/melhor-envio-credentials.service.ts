import { prisma } from '../lib/prisma.js'
import { decryptToken, encryptToken } from './melhor-envio-crypto.service.js'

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
