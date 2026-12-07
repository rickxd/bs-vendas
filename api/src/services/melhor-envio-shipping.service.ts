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

export async function calculateMelhorEnvioShippingQuote(
  input: MelhorEnvioShippingQuoteInput,
) {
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
  }

  return melhorEnvioRequest<unknown>('/api/v2/me/shipment/calculate', {
    method: 'POST',
    body: payload,
  })
}

export async function getMelhorEnvioShippingServices() {
  return melhorEnvioRequest<unknown>('/api/v2/me/shipment/services', {
    method: 'GET',
  })
}
