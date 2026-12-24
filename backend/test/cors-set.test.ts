import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { setup } from './helpers'

let t: Awaited<ReturnType<typeof setup>>
before(async () => { t = await setup({ FRONTEND_URL: 'https://ai.example.com' }) })
after(() => t.close())

test('z FRONTEND_URL zgoda CORS dotyczy tylko tej domeny', async () => {
  const res = await t.request('/api/health', { headers: { Origin: 'https://obca-strona.example' } })
  assert.equal(res.headers.get('access-control-allow-origin'), 'https://ai.example.com')
})
