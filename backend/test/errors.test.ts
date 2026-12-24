import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { setup } from './helpers'

let t: Awaited<ReturnType<typeof setup>>
before(async () => { t = await setup() })
after(() => t.close())

test('zepsuty JSON: 400 w JSON-ie, bez stosu wywołań i ścieżek serwera', async () => {
  const res = await t.request('/api/token', { raw: '{"password": ' })
  assert.equal(res.status, 400)
  const text = await res.text()
  assert.ok(!text.includes('node_modules'), text)
  assert.deepEqual(JSON.parse(text), { error: 'Nieprawidłowe zapytanie' })
})

test('za duże body: 413 w JSON-ie', async () => {
  const res = await t.request('/api/token', { body: { password: 'x'.repeat(3e6) } })
  assert.equal(res.status, 413)
  assert.deepEqual(await res.json(), { error: 'Zapytanie jest za duże' })
})
