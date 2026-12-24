import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { setup } from './helpers'

let t: Awaited<ReturnType<typeof setup>>
before(async () => { t = await setup({ ADMIN_PIN: '' }) })
after(() => t.close())

test('bez ADMIN_PIN panel jest wyłączony, także dla pustego PIN-u', async () => {
  const token = await t.login()
  for (const pin of ['', undefined, 'cokolwiek']) {
    assert.equal((await t.request('/api/admin/login', { token, body: { pin } })).status, 503)
  }
})
