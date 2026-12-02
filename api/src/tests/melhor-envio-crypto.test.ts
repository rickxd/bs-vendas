import 'dotenv/config'

import {
  decryptToken,
  encryptToken,
} from '../services/melhor-envio-crypto.service.js'

const originalToken = 'token-de-teste-bryan-sports'

const encryptedToken = encryptToken(originalToken)
const decryptedToken = decryptToken(encryptedToken)

console.log('Token original:', originalToken)
console.log('Token criptografado:', encryptedToken)
console.log('Token descriptografado:', decryptedToken)

if (originalToken !== decryptedToken) {
  throw new Error('Falha no teste de criptografia!')
}

console.log('Teste de criptografia concluído com sucesso!')

console.log('\nTestando integridade do token...')

const parts = encryptedToken.split(':')

// Altera propositalmente o último caractere do conteúdo criptografado
const lastPart = parts[3]
const modifiedLastPart =
  lastPart.slice(0, -1) + (lastPart.endsWith('0') ? '1' : '0')

parts[3] = modifiedLastPart

const modifiedToken = parts.join(':')

let integrityCheckPassed = false

try {
  decryptToken(modifiedToken)
} catch {
  integrityCheckPassed = true
}

if (!integrityCheckPassed) {
  throw new Error('A verificação de integridade falhou!')
}

console.log('Integridade validada: alterações foram detectadas!')
