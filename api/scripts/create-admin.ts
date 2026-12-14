import { z } from 'zod'
import { prisma } from '../src/lib/prisma.js'
import { hashAdminPassword } from '../src/services/admin-auth.service.js'

const adminInputSchema = z.object({
  name: z.string().trim().min(2).max(150),
  email: z.string().trim().email().max(255).toLowerCase(),
  password: z.string().min(8).max(128),
})

const permissions = [
  'products.read',
  'products.write',
  'orders.read',
  'orders.write',
  'production.read',
  'production.write',
  'users.manage',
]

async function main() {
  const input = adminInputSchema.parse({
    name: process.env.ADMIN_NAME,
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  })

  const existingAdmin = await prisma.admin.findUnique({
    where: { email: input.email },
    select: { id: true },
  })

  if (existingAdmin) {
    throw new Error('Já existe um administrador com este e-mail.')
  }

  await prisma.admin.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash: await hashAdminPassword(input.password),
      permissions,
    },
  })

  console.log('Administrador criado com sucesso!')
}

main()
  .catch((error) => {
    console.error('Erro ao criar administrador:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
