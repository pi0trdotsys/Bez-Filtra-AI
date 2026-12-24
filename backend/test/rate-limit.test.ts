import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { PASSWORD, PIN, setup } from './helpers'

let t: Awaited<ReturnType<typeof setup>>
before(async () => { t = await setup() })
after(() => t.close())

test('limit ogólny: 21. żądanie w minucie z jednego IP dostaje 429, inne IP działa', async () => {
  const ip = '192.0.2.1'
  for (let i = 0; i < 20; i++) assert.equal((await t.request('/api/token', { ip, body: { password: 'x' } })).status, 401)
  const res = await t.request('/api/token', { ip, body: { password: PASSWORD } })
  assert.equal(res.status, 429)
  assert.deepEqual(await res.json(), { error: 'Za dużo zapytań, poczekaj chwilę.' })
  assert.equal((await t.request('/api/token', { ip: '192.0.2.2', body: { password: PASSWORD } })).status, 200)
})

test('limit PIN-u: po 8 próbach nawet poprawny PIN dostaje 429', async () => {
  const token = await t.login()
  const ip = '192.0.2.3'
  for (let i = 0; i < 8; i++) assert.equal((await t.request('/api/admin/login', { ip, token, body: { pin: 'x' } })).status, 401)
  const res = await t.request('/api/admin/login', { ip, token, body: { pin: PIN } })
  assert.equal(res.status, 429)
  assert.deepEqual(await res.json(), { error: 'Za dużo prób, spróbuj później.' })
})
