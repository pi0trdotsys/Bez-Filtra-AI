import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { setup } from './helpers'

let t: Awaited<ReturnType<typeof setup>>
before(async () => { t = await setup({ FRONTEND_URL: undefined }) })
after(() => t.close())

test('bez FRONTEND_URL inne strony nie dostają zgody CORS', async () => {
  const res = await t.request('/api/health', { headers: { Origin: 'https://obca-strona.example' } })
  assert.equal(res.headers.get('access-control-allow-origin'), null)
})
