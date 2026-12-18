import { randomUUID } from 'node:crypto'
import { correiosRequest } from './correios-api.service.js'

const CORREIOS_SERVICES = [
  { code: '03298', name: 'PAC' },
  { code: '03220', name: 'SEDEX' },
] as const

interface CorreiosPriceInput {
  originPostalCode: string
  destinationPostalCode: string
  weightInGrams: number
  insuranceValue: number
  lengthInCm: number
  widthInCm: number
  heightInCm: number
}

interface CorreiosPriceRequestItem {
  coProduto: string
  nuRequisicao: string
  nuContrato: string
  nuDR: number
  cepOrigem: string
  cepDestino: string
  psObjeto: string
  tpObjeto: string
  comprimento: string
  largura: string
  altura: string
  vlDeclarado: string
}

interface CorreiosPriceResponseItem {
  coProduto: string
  nuRequisicao: string
  pcFinal?: string
  txErro?: string
}

export interface CorreiosPriceQuote {
  code: string
  name: string
  price: number
}

function parseCorreiosPrice(value: string): number {
  return Number(value.replace(/\./g, '').replace(',', '.'))
}

export async function getCorreiosPrices(
  input: CorreiosPriceInput,
): Promise<CorreiosPriceQuote[]> {
  const contractNumber = process.env.CORREIOS_CONTRACT_NUMBER
  const drValue = process.env.CORREIOS_DR

  if (!contractNumber || !drValue) {
    throw new Error('Configurações do contrato dos Correios ausentes.')
  }

  const dr = Number(drValue)

  if (!Number.isInteger(dr) || dr <= 0) {
    throw new Error('CORREIOS_DR inválido.')
  }

  const parametrosProduto: CorreiosPriceRequestItem[] = CORREIOS_SERVICES.map(
    (service) => ({
      coProduto: service.code,
      nuRequisicao: randomUUID(),
      nuContrato: contractNumber,
      nuDR: dr,
      cepOrigem: input.originPostalCode.replace(/\D/g, ''),
      cepDestino: input.destinationPostalCode.replace(/\D/g, ''),
      psObjeto: String(input.weightInGrams),
      tpObjeto: '2',
      comprimento: String(input.lengthInCm),
      largura: String(input.widthInCm),
      altura: String(input.heightInCm),
      vlDeclarado: input.insuranceValue.toFixed(2).replace('.', ','),
    }),
  )

  const response = await correiosRequest<CorreiosPriceResponseItem[]>(
    '/v1/nacional/',
    {
      method: 'POST',
      body: {
        idLote: randomUUID(),
        parametrosProduto,
      },
    },
  )

  return response.flatMap((item) => {
    if (item.txErro) {
      return []
    }

    const service = CORREIOS_SERVICES.find(
      (service) => service.code === item.coProduto,
    )

    if (!service) {
      return []
    }

    if (!item.pcFinal) {
      return []
    }

    const price = parseCorreiosPrice(item.pcFinal)

    if (!Number.isFinite(price) || price <= 0) {
      return []
    }

    return [
      {
        code: service.code,
        name: service.name,
        price,
      },
    ]
  })
}
