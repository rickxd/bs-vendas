import { Prisma } from '../../generated/prisma/client.js'
import { prisma } from '../lib/prisma.js'
import {
  CreateCategoryInput,
  UpdateCategoryInput,
} from '../schemas/category.schema.js'
import { AppError } from '../utils/app-error.js'

export async function findAllCategories() {
  return prisma.productCategory.findMany({
    orderBy: {
      name: 'asc',
    },
  })
}

export async function findCategoryById(id: string) {
  const category = await prisma.productCategory.findUnique({
    where: {
      id,
    },
  })

  if (!category) {
    throw new AppError(404, 'Categoria não encontrada.')
  }

  return category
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

export async function updateCategory(id: string, data: UpdateCategoryInput) {
  try {
    const existingCategory = await prisma.productCategory.findFirst({
      where: {
        id: { not: id },
        name: {
          equals: data.name,
          mode: 'insensitive',
        },
      },
    })

    if (existingCategory) {
      throw new AppError(409, 'Já existe uma categoria com esse nome.')
    }

    return await prisma.productCategory.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description ?? null,
      },
    })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        throw new AppError(409, 'Já existe uma categoria com esse nome.')
      }

      if (error.code === 'P2025') {
        throw new AppError(404, 'Categoria não encontrada.')
      }
    }

    throw error
  }
}

export async function disableCategory(id: string) {
  const category = await prisma.productCategory.findUnique({
    where: { id },
  })

  if (!category) {
    throw new AppError(404, 'Categoria não encontrada.')
  }

  if (!category.isActive) {
    throw new AppError(409, 'Esta categoria já está desativada.')
  }

  return prisma.productCategory.update({
    where: { id },
    data: {
      isActive: false,
    },
  })
}

export async function findActiveCategories() {
  return prisma.productCategory.findMany({
    where: {
      isActive: true,
    },
    orderBy: {
      name: 'asc',
    },
  })
}
