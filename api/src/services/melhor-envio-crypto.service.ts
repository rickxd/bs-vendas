
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from 'node:crypto'

function getEncryptionKey(): Buffer {
  const key = process.env.MELHOR_ENVIO_ENCRYPTION_KEY

  if (!key || !/^[0-9a-fA-F]{64}$/.test(key)) {
    throw new Error(
      'Chave de criptografia do Melhor Envio inválida ou não configurada.',
    )
  }

  return Buffer.from(key, 'hex')
}

export function encryptToken(token: string): string {
  const key = getEncryptionKey()

  // IV de 12 bytes, recomendado para AES-GCM
  const iv = randomBytes(12)

  const cipher = createCipheriv('aes-256-gcm', key, iv)

  const encrypted = Buffer.concat([
    cipher.update(token, 'utf8'),
    cipher.final(),
  ])

  const authTag = cipher.getAuthTag()

  return [
    'v1',
    iv.toString('hex'),
    authTag.toString('hex'),
    encrypted.toString('hex'),
  ].join(':')
}

export function decryptToken(encryptedToken: string): string {
  const key = getEncryptionKey()

  const [version, ivHex, authTagHex, encryptedHex] =
    encryptedToken.split(':')

  if (
    version !== 'v1' ||
    !ivHex ||
    !authTagHex ||
    !encryptedHex
  ) {
    throw new Error('Formato de token criptografado inválido.')
  }

  try {
    const iv = Buffer.from(ivHex, 'hex')
    const authTag = Buffer.from(authTagHex, 'hex')
    const encrypted = Buffer.from(encryptedHex, 'hex')

    if (iv.length !== 12 || authTag.length !== 16) {
      throw new Error('Dados criptográficos inválidos.')
    }

    const decipher = createDecipheriv('aes-256-gcm', key, iv)

    decipher.setAuthTag(authTag)

    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ])

    return decrypted.toString('utf8')
  } catch {
    throw new Error(
      'Não foi possível descriptografar o token do Melhor Envio.',
    )
  }
}
