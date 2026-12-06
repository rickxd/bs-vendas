import { redeRequest } from './rede-api.service.js'

export interface CreateRedeCardPaymentRequest {
  reference: string
  amount: number
  cardNumber: string
  expirationMonth: number
  expirationYear: number
  securityCode: string
  cardholderName?: string
  installments?: number
}

export interface RedeCardResponse {
  reference: string
  tid: string
  nsu?: string
  dateTime?: string
  amount: number
  installments?: number
  cardBin?: string
  last4?: string
  returnCode: string
  returnMessage: string
  brand?: {
    name?: string
    returnCode?: string
    returnMessage?: string
    authorizationCode?: string
    brandTid?: string
  }
}

interface RedeCardTransactionDetails {
  dateTime: string
  returnCode: string
  returnMessage: string
  affiliation: number
  status: 'Approved' | 'Denied' | 'Canceled' | 'Pending'
  reference: string
  tid: string
  nsu?: string
  authorizationCode?: string
  kind: 'Credit' | 'Debit'
  amount: number
  installments?: number
  cardBin?: string
  last4?: string
}

export interface RedeCardTransactionQueryResponse {
  requestDateTime: string
  authorization: RedeCardTransactionDetails
  capture?: {
    dateTime: string
    nsu?: string
    amount: number
  }
}

export async function createRedeCardPayment(
  data: CreateRedeCardPaymentRequest,
): Promise<RedeCardResponse> {
  const expirationYear =
    data.expirationYear <= 99 ? 2000 + data.expirationYear : data.expirationYear
  const requestData = {
    capture: true,
    kind: 'credit',
    reference: data.reference,
    amount: data.amount,
    cardNumber: data.cardNumber,
    expirationMonth: data.expirationMonth,
    expirationYear,
    securityCode: data.securityCode,
    ...(data.cardholderName && {
      cardholderName: data.cardholderName,
    }),
    ...(data.installments &&
      data.installments > 1 && {
        installments: data.installments,
      }),
  }

  return redeRequest<RedeCardResponse>('/v2/transactions', {
    method: 'POST',
    body: requestData,
  })
}

export async function getRedeCardTransaction(
  tid: string,
): Promise<RedeCardTransactionQueryResponse> {
  return redeRequest<RedeCardTransactionQueryResponse>(
    `/v2/transactions/${encodeURIComponent(tid)}`,
    {
      method: 'GET',
    },
  )
}

export async function getRedeCardTransactionByReference(
  reference: string,
): Promise<RedeCardTransactionQueryResponse> {
  const params = new URLSearchParams({ reference })

  return redeRequest<RedeCardTransactionQueryResponse>(
    `/v2/transactions?${params.toString()}`,
    {
      method: 'GET',
    },
  )
}
