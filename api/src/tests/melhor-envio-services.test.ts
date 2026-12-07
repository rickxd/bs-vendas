import 'dotenv/config'

import { getMelhorEnvioShippingServices } from '../services/melhor-envio-shipping.service.js'

async function testShippingServices() {
  try {
    const services = await getMelhorEnvioShippingServices()

    console.dir(services, { depth: null })
  } catch (error) {
    console.error('Erro ao consultar serviços:', error)
  }
}

await testShippingServices()
