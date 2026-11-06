import { prisma } from '../lib/prisma.js'

export async function findAllCategories() {
  return prisma.productCategory.findMany({
    orderBy: {
      name: 'asc',
    },
  })
}
