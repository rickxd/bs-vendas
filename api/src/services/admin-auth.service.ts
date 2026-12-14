import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { prisma } from '../lib/prisma.js'
import type { LoginAdminInput } from '../schemas/admin-auth.schema.js'
import { AppError } from '../utils/app-error.js'

const scryptAsync = promisify(scrypt)
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000
const PASSWORD_KEY_LENGTH = 64

export interface AuthenticatedAdmin {
  id: string
  name: string
  email: string
  permissions: string[]
}

function hashSessionToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

export async function hashAdminPassword(password: string) {
  const salt = randomBytes(16)

  const derivedKey = (await scryptAsync(
    password,
    salt,
    PASSWORD_KEY_LENGTH,
  )) as Buffer

  return `${salt.toString('hex')}:${derivedKey.toString('hex')}`
}

async function verifyPassword(password: string, passwordHash: string) {
  const [saltHex, keyHex] = passwordHash.split(':')

  if (!saltHex || !keyHex) return false

  const expectedKey = Buffer.from(keyHex, 'hex')

  if (expectedKey.length !== PASSWORD_KEY_LENGTH) return false

  const actualKey = (await scryptAsync(
    password,
    Buffer.from(saltHex, 'hex'),
    PASSWORD_KEY_LENGTH,
  )) as Buffer

  return timingSafeEqual(expectedKey, actualKey)
}

async function createAdminSession(adminId: string) {
  const token = randomBytes(32).toString('hex')

  await prisma.adminSession.create({
    data: {
      adminId,
      tokenHash: hashSessionToken(token),
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    },
  })

  return token
}

export async function loginAdmin(input: LoginAdminInput) {
  const admin = await prisma.admin.findUnique({
    where: { email: input.email },
    select: {
      id: true,
      name: true,
      email: true,
      passwordHash: true,
      permissions: true,
      isActive: true,
    },
  })

  if (
    !admin ||
    !admin.isActive ||
    !(await verifyPassword(input.password, admin.passwordHash))
  ) {
    throw new AppError(401, 'E-mail ou senha inválidos.')
  }

  const safeAdmin: AuthenticatedAdmin = {
    id: admin.id,
    name: admin.name,
    email: admin.email,
    permissions: admin.permissions,
  }

  return {
    admin: safeAdmin,
    token: await createAdminSession(admin.id),
  }
}

export async function getAdminForSession(
  token: string,
): Promise<AuthenticatedAdmin | null> {
  const tokenHash = hashSessionToken(token)

  const session = await prisma.adminSession.findUnique({
    where: { tokenHash },
    select: {
      expiresAt: true,
      admin: {
        select: {
          id: true,
          name: true,
          email: true,
          permissions: true,
          isActive: true,
        },
      },
    },
  })

  if (!session) return null

  if (session.expiresAt <= new Date() || !session.admin.isActive) {
    await prisma.adminSession.deleteMany({ where: { tokenHash } })
    return null
  }

  return {
    id: session.admin.id,
    name: session.admin.name,
    email: session.admin.email,
    permissions: session.admin.permissions,
  }
}

export async function deleteAdminSession(token: string) {
  await prisma.adminSession.deleteMany({
    where: { tokenHash: hashSessionToken(token) },
  })
}

export const adminSessionTtlMs = SESSION_TTL_MS
