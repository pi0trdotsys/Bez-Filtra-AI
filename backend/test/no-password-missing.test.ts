import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { setup } from './helpers'

let t: Awaited<ReturnType<typeof setup>>
before(async () => { t = await setup({ ACCESS_PASSWORD: undefined }) })
after(() => t.close())

test('brak ACCESS_PASSWORD: logowanie zawsze odrzucone', async () => {
  for (const body of [{}, { password: '' }, { password: null }, { password: 'undefined' }]) {
    assert.equal((await t.request('/api/token', { body })).status, 401, JSON.stringify(body))
  }
})
