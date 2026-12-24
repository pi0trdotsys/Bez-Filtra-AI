import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { setup, sseEvents } from './helpers'

let t: Awaited<ReturnType<typeof setup>>
before(async () => { t = await setup({ OLLAMA_URL: 'http://127.0.0.1:1' }) })
after(() => t.close())

test('Ollama nie działa: health/status/models dają 503, a nie zawieszenie', async () => {
  const token = await t.login()
  for (const path of ['/api/health', '/api/status', '/api/models']) {
    assert.equal((await t.request(path, { token })).status, 503, path)
  }
})

test('Ollama nie działa: czat kończy strumień zdarzeniem error i loguje błąd', async () => {
  const res = await t.request('/api/chat', { token: await t.login(), body: { messages: [{ role: 'user', content: 'hej' }] } })
  const events = sseEvents(await res.text())
  assert.equal(events.length, 1)
  assert.ok(events[0].error)
  assert.equal(t.inserts().length, 1)
  assert.equal(t.inserts()[0][3], 'hej')
  assert.equal(t.inserts()[0][5], events[0].error)
})
