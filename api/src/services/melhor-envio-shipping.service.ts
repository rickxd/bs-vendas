import { melhorEnvioRequest } from './melhor-envio-api.service.js'

interface MelhorEnvioShippingQuoteInput {
  fromPostalCode: string
  toPostalCode: string
  weightInGrams: number
  insuranceValue: number
}

interface MelhorEnvioVolume {
  width: number
  height: number
  length: number
  weight: number
  insurance: number
}

interface MelhorEnvioShippingQuotePayload {
  from: {
    postal_code: string
  }
  to: {
    postal_code: string
  }
  volumes: MelhorEnvioVolume[]
  options: {
    receipt: boolean
    own_hand: boolean
  }
  services?: string
}

interface MelhorEnvioShippingService {
  id: number
  name: string
  status: string
  company: {
    id: number
    name: string
    status: string
  }
}

interface MelhorEnvioShippingQuote {
  id: number
  name: string
  price?: string
  error?: string
  delivery_time?: number
  delivery_range?: {
    min: number
    max: number
  }
  company: {
    id: number
    name: string
  }
}

export async function calculateMelhorEnvioShippingQuote(
  input: MelhorEnvioShippingQuoteInput,
) {
  const availableServices = await getAvailableCorreiosServices()

  if (availableServices.length === 0) {
    throw new Error('Nenhum serviço dos Correios está disponível no momento.')
  }

  const serviceIds = availableServices.map((service) => service.id)

  const payload: MelhorEnvioShippingQuotePayload = {
    from: {
      postal_code: input.fromPostalCode.replace(/\D/g, ''),
    },
    to: {
      postal_code: input.toPostalCode.replace(/\D/g, ''),
    },
    volumes: [
      {
        width: 20,
        height: 20,
        length: 20,
        weight: input.weightInGrams / 1000,
        insurance: input.insuranceValue,
      },
    ],
    options: {
      receipt: false,
      own_hand: false,
    },
    services: serviceIds.join(','),
  }

  return melhorEnvioRequest<MelhorEnvioShippingQuote[]>(
    '/api/v2/me/shipment/calculate',
    { method: 'POST', body: payload },
  )
}

export async function getAvailableShippingQuotes(
  input: MelhorEnvioShippingQuoteInput,
): Promise<MelhorEnvioShippingQuote[]> {
  const quotes = await calculateMelhorEnvioShippingQuote(input)

  return quotes.filter(
    (quote): quote is MelhorEnvioShippingQuote & { price: string } =>
      !quote.error &&
      quote.price !== undefined &&
      Number.isFinite(Number(quote.price)) &&
      Number(quote.price) > 0,
  )
}

export async function getMelhorEnvioShippingServices(): Promise<
  MelhorEnvioShippingService[]
> {
  return melhorEnvioRequest<MelhorEnvioShippingService[]>(
    '/api/v2/me/shipment/services',
    { method: 'GET' },
  )
}

export async function getAvailableCorreiosServices(): Promise<
  MelhorEnvioShippingService[]
> {
  const services = await getMelhorEnvioShippingServices()

  return services.filter(
    (service) =>
      service.status === 'available' &&
      service.company.status === 'available' &&
      service.company.name === 'Correios' &&
      ['PAC', 'SEDEX'].includes(service.name),
  )
}
