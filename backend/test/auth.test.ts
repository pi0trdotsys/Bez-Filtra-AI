import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import jwt from 'jsonwebtoken'
import { PASSWORD, PIN, SECRET, setup } from './helpers'

let t: Awaited<ReturnType<typeof setup>>
before(async () => { t = await setup() })
after(() => t.close())

const ttl = (token: string) => { const d = jwt.verify(token, SECRET) as jwt.JwtPayload; return d.exp! - d.iat! }

test('logowanie: dobre hasło daje token na 30 dni bez flagi admina', async () => {
  const res = await t.request('/api/token', { body: { password: PASSWORD } })
  assert.equal(res.status, 200)
  const { token } = (await res.json()) as { token: string }
  assert.equal(ttl(token), 30 * 86400)
  assert.equal((jwt.decode(token) as jwt.JwtPayload).admin, undefined)
})

test('logowanie: złe, puste i brakujące hasło daje 401', async () => {
  for (const body of [{ password: 'nie-to' }, { password: '' }, { password: null }, { password: [PASSWORD] }, {}]) {
    assert.equal((await t.request('/api/token', { body })).status, 401, JSON.stringify(body))
  }
})

test('chronione endpointy odrzucają brak tokenu i tokeny niepoprawne', async () => {
  const bad = {
    'zły podpis': jwt.sign({ admin: true }, 'inny-sekret'),
    'wygasły': jwt.sign({ admin: true }, SECRET, { expiresIn: -10 }),
    'alg none': jwt.sign({ admin: true }, '', { algorithm: 'none' }),
    'śmieci': 'abc',
  }
  const endpoints: [string, object?][] = [
    ['/api/token/refresh', {}], ['/api/chat', { messages: [] }], ['/api/title', { text: 'x' }], ['/api/models'],
    ['/api/admin/login', { pin: PIN }], ['/api/admin/conversations'], ['/api/admin/stats'],
  ]
  for (const [path, body] of endpoints) {
    assert.equal((await t.request(path, { body })).status, 401, `${path} bez tokenu`)
    for (const [name, token] of Object.entries(bad)) {
      assert.equal((await t.request(path, { body, token })).status, 401, `${path}: ${name}`)
    }
  }
  assert.equal(t.query.mock.callCount(), 0)
  assert.equal(t.ollama.chats.length, 0)
})

test('odświeżenie tokenu wydaje nowy ważny token', async () => {
  const res = await t.request('/api/token/refresh', { method: 'POST', token: await t.login() })
  assert.equal(res.status, 200)
  assert.equal(ttl(((await res.json()) as { token: string }).token), 30 * 86400)
})

test('panel admina: zwykły token nie wystarcza', async () => {
  const token = await t.login()
  for (const path of ['/api/admin/conversations', '/api/admin/stats']) {
    assert.equal((await t.request(path, { token })).status, 403)
  }
})

test('panel admina: zły PIN 401, dobry PIN daje token admina na 12 h', async () => {
  const token = await t.login()
  for (const pin of ['0000', '', undefined, Number(PIN), [PIN]]) {
    assert.equal((await t.request('/api/admin/login', { token, body: { pin } })).status, 401, String(pin))
  }
  const res = await t.request('/api/admin/login', { token, body: { pin: PIN } })
  assert.equal(res.status, 200)
  const admin = ((await res.json()) as { token: string }).token
  assert.equal(ttl(admin), 12 * 3600)
  assert.equal((await t.request('/api/admin/stats', { token: admin })).status, 200)
})
