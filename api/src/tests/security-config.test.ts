import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  getFrontendOrigin,
  getRedeBaseUrl,
  getRedeTokenUrl,
} from '../utils/security-config.js'

test('requires a configured HTTPS frontend origin in production', () => {
  assert.throws(
    () => getFrontendOrigin('', 'production'),
    /FRONTEND_ORIGIN precisa ser configurada/,
  )
  assert.throws(
    () => getFrontendOrigin('http://store.example', 'production'),
    /FRONTEND_ORIGIN deve usar HTTPS/,
  )
  assert.equal(
    getFrontendOrigin('https://store.example', 'production'),
    'https://store.example',
  )
})

test('rejects frontend values that are not exact origins', () => {
  assert.throws(
    () => getFrontendOrigin('https://store.example/', 'development'),
    /sem caminho ou barra final/,
  )
  assert.throws(
    () => getFrontendOrigin('*', 'development'),
    /URL absoluta válida/,
  )
})

test('requires HTTPS for the Rede base URL in production', () => {
  assert.throws(() => getRedeBaseUrl('', 'production'), /não foi configurada/)
  assert.throws(
    () => getRedeBaseUrl('http://rede.example', 'production'),
    /REDE_BASE_URL deve usar HTTPS/,
  )
  assert.equal(
    getRedeBaseUrl('https://rede.example', 'production'),
    'https://rede.example',
  )
})

test('requires HTTPS for the Rede OAuth URL in production', () => {
  assert.throws(() => getRedeTokenUrl('', 'production'), /não foi configurada/)
  assert.throws(
    () => getRedeTokenUrl('http://rede.example/oauth', 'production'),
    /REDE_TOKEN_URL deve usar HTTPS/,
  )
  assert.equal(
    getRedeTokenUrl('https://rede.example/oauth', 'production'),
    'https://rede.example/oauth',
  )
})
