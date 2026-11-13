import { prisma } from '../lib/prisma.js'
import type { CreateProductInput } from '../schemas/product.schema.js'
import { AppError } from '../utils/app-error.js'

export async function findAllProducts() {
  return prisma.product.findMany({
    include: {
      category: true,
    },
    orderBy: {
      name: 'asc',
    },
  })
}

export async function findProductById(id: string) {
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      category: true,
    },
  })

  if (!product) {
    throw new AppError(404, 'Produto não encontrado.')
  }

  return product
}

export async function createProduct(data: CreateProductInput) {
  const category = await prisma.productCategory.findUnique({
    where: {
      id: data.categoryId,
    },
  })

  if (!category) {
    throw new AppError(404, 'Categoria não encontrada.')
  }

  if (!category.isActive) {
    throw new AppError(
      409,
      'Não é possível cadastrar produtos em uma categoria desativada.',
    )
  }

  return prisma.product.create({
    data: {
      categoryId: data.categoryId,
      name: data.name,
      description: data.description,
      pricePix: data.pricePix,
      priceCreditCard: data.priceCreditCard,
      imageUrl: data.imageUrl,
    },
    include: {
      category: true,
    },
  })
}
