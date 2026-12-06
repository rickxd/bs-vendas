import { createHash, timingSafeEqual } from 'node:crypto'
import { prisma } from '../lib/prisma.js'
import { AppError } from '../utils/app-error.js'

export async function authorizeOrderAccess(
  orderId: string,
  customerId?: string,
  checkoutToken?: string,
): Promise<void> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      customerId: true,
      checkoutTokenHash: true,
    },
  })

  if (!order) {
    throw new AppError(404, 'Pedido não encontrado.')
  }

  // Cliente autenticado: verifica a propriedade do pedido.
  if (customerId && order.customerId === customerId) {
    return
  }

  // Visitante: verifica o token privado do checkout.
  if (
    !order.customerId &&
    order.checkoutTokenHash &&
    checkoutToken &&
    /^[a-f0-9]{64}$/i.test(checkoutToken)
  ) {
    const receivedHash = createHash('sha256')
      .update(checkoutToken)
      .digest('hex')

    const storedHash = Buffer.from(order.checkoutTokenHash, 'hex')
    const receivedHashBuffer = Buffer.from(receivedHash, 'hex')

    if (
      storedHash.length === receivedHashBuffer.length &&
      timingSafeEqual(storedHash, receivedHashBuffer)
    ) {
      return
    }
  }

  throw new AppError(403, 'Você não tem autorização para acessar este pedido.')
}
