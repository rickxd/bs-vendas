import 'dotenv/config'
import { getCorreiosToken } from '../src/services/correios/correios-token.service.js'

async function main() {
  console.log('Testando autenticação dos Correios...\n')

  const startedAt = Date.now()

  try {
    const token = await getCorreiosToken()

    console.log('Autenticação realizada com sucesso!')
    console.log(`Tempo de resposta: ${Date.now() - startedAt}ms`)
    console.log(`Token recebido: ${token ? 'Sim' : 'Não'}`)
  } catch (error) {
    console.error('Falha na autenticação:')

    if (error instanceof Error) {
      console.error(error.message)
    } else {
      console.error('Erro desconhecido.')
    }

    process.exitCode = 1
  }
}

main()
