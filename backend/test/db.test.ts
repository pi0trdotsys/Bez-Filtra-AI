import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { setup } from './helpers'

let t: Awaited<ReturnType<typeof setup>>
before(async () => { t = await setup({ POWER_WATTS: '45.5' }) })
after(() => t.close())

// Pozycje parametrów INSERT-a dla kolumn INTEGER w conversation_logs.
const INTEGER_PARAMS = { wall_ms: 6, load_ms: 7, prompt_tok: 8, prompt_ms: 9, gen_tok: 10, power_watts: 15 }

test('każda kolumna INTEGER dostaje liczbę całkowitą, także przy ułamkowym POWER_WATTS', async () => {
  const res = await t.request('/api/chat', { token: await t.login(), body: { messages: [{ role: 'user', content: 'hej' }] } })
  await res.text()
  for (const [col, i] of Object.entries(INTEGER_PARAMS)) {
    assert.ok(Number.isInteger(t.inserts()[0][i]), `${col} = ${t.inserts()[0][i]}`)
  }
})

test('rekord bez statystyk (błąd, przerwanie) zapisuje NULL-e, a zera pozostają zerami', async () => {
  const { logConversation } = await import('../src/db')
  t.query.mock.resetCalls()
  await logConversation({ ts: 'T', model: 'm', question: 'q', answer: '', error: 'e' })
  assert.deepEqual(t.inserts()[0], ['T', null, 'm', 'q', '', 'e', ...Array(11).fill(null)])
  await logConversation({ ts: 'T', model: 'm', question: 'q', answer: '', stats: { wallMs: 0, loadMs: 0, promptTok: 0, promptMs: 0, genTok: 0, genSec: 0, tps: 0 } })
  assert.deepEqual(t.inserts()[1].slice(6, 13), Array(7).fill(0))
})
