import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { Prisma } from '../../generated/prisma/client.js'
import { prisma } from '../lib/prisma.js'
import type {
  LoginCustomerInput,
  RegisterCustomerInput,
} from '../schemas/auth.schema.js'
import { AppError } from '../utils/app-error.js'

const scryptAsync = promisify(scrypt)
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000
const PASSWORD_KEY_LENGTH = 64

export interface AuthenticatedCustomer {
  id: string
  name: string
  email: string
  phone: string
}

function hashSessionToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

async function hashPassword(password: string) {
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

async function createSession(customerId: string) {
  const token = randomBytes(32).toString('hex')
  await prisma.customerSession.create({
    data: {
      customerId,
      tokenHash: hashSessionToken(token),
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    },
  })

  return token
}

export async function registerCustomer(input: RegisterCustomerInput) {
  const existingCustomer = await prisma.customer.findUnique({
    where: { email: input.email },
    select: { id: true },
  })

  if (existingCustomer) {
    throw new AppError(409, 'Já existe uma conta com este e-mail.')
  }

  try {
    const customer = await prisma.customer.create({
      data: {
        name: input.name,
        email: input.email,
        phone: input.phone,
        passwordHash: await hashPassword(input.password),
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
      },
    })

    return { customer, token: await createSession(customer.id) }
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new AppError(409, 'Já existe uma conta com este e-mail.')
    }

    throw error
  }
}

export async function loginCustomer(input: LoginCustomerInput) {
  const customer = await prisma.customer.findUnique({
    where: { email: input.email },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      passwordHash: true,
    },
  })

  if (
    !customer?.passwordHash ||
    !(await verifyPassword(input.password, customer.passwordHash))
  ) {
    throw new AppError(401, 'E-mail ou senha inválidos.')
  }

  const safeCustomer = {
    id: customer.id,
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
  }
  return { customer: safeCustomer, token: await createSession(customer.id) }
}

export async function getCustomerForSession(
  token: string,
): Promise<AuthenticatedCustomer | null> {
  const tokenHash = hashSessionToken(token)
  const session = await prisma.customerSession.findUnique({
    where: { tokenHash },
    select: {
      expiresAt: true,
      customer: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
        },
      },
    },
  })

  if (!session) return null

  if (session.expiresAt <= new Date()) {
    await prisma.customerSession.deleteMany({ where: { tokenHash } })
    return null
  }

  return session.customer
}

export async function deleteCustomerSession(token: string) {
  await prisma.customerSession.deleteMany({
    where: { tokenHash: hashSessionToken(token) },
  })
}

export const customerSessionTtlMs = SESSION_TTL_MS
