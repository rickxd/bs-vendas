import { redeRequest } from './rede-api.service.js'

interface CreateRedePixRequest {
  kind: 'Pix'
  reference: string
  amount: number
  qrCode: {
    dateTimeExpiration: string
  }
}

interface RedePixResponse {
  reference: string
  tid: string
  dateTime: string
  amount: number
  qrCodeResponse: {
    dateTimeExpiration: string
    qrCodeImage: string
    qrCodeData: string
  }
  returnCode: string
  returnMessage: string
  links: Array<{
    method: string
    rel: string
    href: string
  }>
}

interface RedePixTransactionLink {
  method: string
  rel: string
  href: string
}

interface RedePixPendingTransactionResponse {
  requestDateTime: string
  qrCodeResponse: {
    dateTime: string
    returnCode: string
    returnMessage: string
    affiliation: number
    status: 'Pending'
    reference: string
    tid: string
    kind: 'Pix'
    amount: number
    expirationQrCode: string
    qrCodeData: string
    qrCodeImage: string
    origin: number
  }
  links: RedePixTransactionLink[]
}

interface RedePixApprovedTransactionResponse {
  requestDateTime: string
  authorization: {
    dateTime: string
    returnCode: string
    returnMessage: string
    affiliation: number
    status: 'Approved'
    reference: string
    tid: string
    kind: 'Pix'
    amount: number
    origin: number
    txId: string
  }
  capture?: {
    dateTime: string
    amount: number
  }
  links: RedePixTransactionLink[]
}

type RedePixTransactionResponse =
  RedePixPendingTransactionResponse | RedePixApprovedTransactionResponse

function getPixExpirationDate(): string {
  const expirationDate = new Date()
  expirationDate.setMinutes(expirationDate.getMinutes() + 30)

  const year = expirationDate.getFullYear()
  const month = String(expirationDate.getMonth() + 1).padStart(2, '0')
  const day = String(expirationDate.getDate()).padStart(2, '0')
  const hours = String(expirationDate.getHours()).padStart(2, '0')
  const minutes = String(expirationDate.getMinutes()).padStart(2, '0')
  const seconds = String(expirationDate.getSeconds()).padStart(2, '0')

  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}`
}

export async function createRedePix(
  data: Omit<CreateRedePixRequest, 'qrCode'>,
): Promise<RedePixResponse> {
  const requestData: CreateRedePixRequest = {
    ...data,
    qrCode: {
      dateTimeExpiration: getPixExpirationDate(),
    },
  }

  return redeRequest<RedePixResponse>('/v2/transactions', {
    method: 'POST',
    body: requestData,
  })
}

export async function getRedePixTransaction(
  tid: string,
): Promise<RedePixTransactionResponse> {
  return redeRequest<RedePixTransactionResponse>(
    `/v2/transactions/${encodeURIComponent(tid)}`,
    {
      method: 'GET',
    },
  )
}

export async function getRedePixTransactionByReference(
  reference: string,
): Promise<RedePixTransactionResponse> {
  const params = new URLSearchParams({ reference })

  return redeRequest<RedePixTransactionResponse>(
    `/v2/transactions?${params.toString()}`,
    {
      method: 'GET',
    },
  )
}
