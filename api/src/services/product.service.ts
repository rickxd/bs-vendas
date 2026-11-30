import { prisma } from '../lib/prisma.js'
import type {
  CreateProductInput,
  UpdateProductInput,
} from '../schemas/product.schema.js'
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

export async function findActiveProducts() {
  return prisma.product.findMany({
    where: {
      isActive: true,
      category: {
        isActive: true,
      },
    },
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
      weightInGrams: data.weightInGrams ?? null,
      imageUrl: data.imageUrl,
      options: data.options,
      isAvailable: data.isAvailable ?? true,
    },
    include: {
      category: true,
    },
  })
}

export async function updateProduct(id: string, data: UpdateProductInput) {
  // Verifica se o produto existe.
  const existingProduct = await findProductById(id)

  // Verifica se a categoria informada existe.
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
      'Não é possível associar o produto a uma categoria desativada.',
    )
  }

  // Atualiza o produto.
  return prisma.product.update({
    where: {
      id,
    },
    data: {
      categoryId: data.categoryId,
      name: data.name,
      description: data.description,
      pricePix: data.pricePix ?? null,
      priceCreditCard: data.priceCreditCard ?? null,
      weightInGrams:
        data.weightInGrams === undefined
          ? existingProduct.weightInGrams
          : data.weightInGrams,
      imageUrl: data.imageUrl,
      options: data.options,
      isAvailable: data.isAvailable ?? existingProduct.isAvailable,
    },
    include: {
      category: true,
    },
  })
}

export async function disableProduct(id: string) {
  const product = await prisma.product.findUnique({
    where: { id },
  })

  if (!product) {
    throw new AppError(404, 'Produto não encontrado.')
  }

  if (!product.isActive) {
    throw new AppError(409, 'Este produto já está desativado.')
  }

  return prisma.product.update({
    where: { id },
    data: {
      isActive: false,
    },
    include: {
      category: true,
    },
  })
}
