import { Prisma } from '../../generated/prisma/client.js'
import { prisma } from '../lib/prisma.js'
import { CreateCategoryInput } from '../schemas/category.schema.js'
import { AppError } from '../utils/app-error.js'

export async function findAllCategories() {
  return prisma.productCategory.findMany({
    orderBy: {
      name: 'asc',
    },
  })
}

export async function createCategory(data: CreateCategoryInput) {
  try {
    const existingCategory = await prisma.productCategory.findFirst({
      where: {
        name: {
          equals: data.name,
          mode: 'insensitive',
        },
      },
    })

    if (existingCategory) {
      throw new AppError(409, 'Já existe uma categoria com esse nome.')
    }

    return await prisma.productCategory.create({
      data: {
        name: data.name,
        description: data.description,
      },
    })
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new AppError(409, 'Já existe uma categoria com esse nome.')
    }

    throw error
  }
}
