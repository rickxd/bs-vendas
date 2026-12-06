import { AppError } from '../utils/app-error.js'

export interface CardPaymentApprovalTransaction {
  payment: {
    updateMany(args: {
      where: {
        id: string
        status: 'PROCESSING'
        providerReference: string
      }
      data: {
        status: 'APPROVED'
        transactionId: string
      }
    }): Promise<{ count: number }>
  }
  order: {
    updateMany(args: {
      where: {
        id: string
        status: 'PENDING_PAYMENT'
      }
      data: {
        status: 'PAID'
      }
    }): Promise<{ count: number }>
  }
}

export async function markCardPaymentAsApproved(
  tx: CardPaymentApprovalTransaction,
  paymentId: string,
  orderId: string,
  providerReference: string,
  transactionId: string,
): Promise<void> {
  const updatedPayment = await tx.payment.updateMany({
    where: {
      id: paymentId,
      status: 'PROCESSING',
      providerReference,
    },
    data: {
      status: 'APPROVED',
      transactionId,
    },
  })

  if (updatedPayment.count !== 1) {
    throw new AppError(409, 'O pagamento foi alterado durante a reconciliação.')
  }

  const updatedOrder = await tx.order.updateMany({
    where: {
      id: orderId,
      status: 'PENDING_PAYMENT',
    },
    data: {
      status: 'PAID',
    },
  })

  if (updatedOrder.count !== 1) {
    throw new AppError(409, 'Não foi possível confirmar o estado do pedido.')
  }
}
