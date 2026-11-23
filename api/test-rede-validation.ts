import { validateRedePixApproval } from './src/services/rede/rede-webhook.service.js'

const expectedAffiliation = '93616630'

const authorization = {
  status: 'Approved',
  kind: 'Pix',
  tid: '40012611221521467321',
  reference: 'bryan-teste',
  amount: 24000,
  returnCode: '00',
  affiliation: 93616630,
} as Parameters<typeof validateRedePixApproval>[0]

const payment = {
  amount: { toNumber: () => 240 },
  providerReference: 'bryan-teste',
} as Parameters<typeof validateRedePixApproval>[1]

function testValidation(
  description: string,
  auth: typeof authorization,
  companyNumber: string,
) {
  const result = validateRedePixApproval(
    auth,
    payment,
    '40012611221521467321',
    companyNumber,
    expectedAffiliation,
  )

  console.log(`${description}:`, result)
}

// 1. Todos os dados corretos
testValidation('Dados corretos', authorization, expectedAffiliation)

// 2. Código de retorno incorreto
testValidation(
  'Código de retorno incorreto',
  { ...authorization, returnCode: '05' },
  expectedAffiliation,
)

// 3. Afiliação da autorização incorreta
testValidation(
  'Afiliação da autorização incorreta',
  { ...authorization, affiliation: 12345678 },
  expectedAffiliation,
)

// 4. Afiliação da notificação incorreta
testValidation('Afiliação da notificação incorreta', authorization, '12345678')
