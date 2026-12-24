import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

// Vite sam rozwiązuje alias "@/" i TypeScript - osobny runner jest zbędny.
const vite = await createServer({ server: { middlewareMode: true, ws: false, watch: null }, optimizeDeps: { noDiscovery: true }, appType: 'custom', logLevel: 'error' })
after(() => vite.close())
globalThis.localStorage = { getItem: () => 'token' }
const { streamChat } = await vite.ssrLoadModule('/src/api/chat.ts')

const collect = async body => {
  globalThis.fetch = async () => new Response(body)
  const events = []
  let error
  try { for await (const e of streamChat([])) events.push(e) } catch (e) { error = e.message }
  return { events, error }
}

test('streamChat: treść i statystyki, komentarze i zepsute linie pominięte', async () => {
  const { events, error } = await collect(': ping\n\ndata: {"content":"a"}\n\ndata: {zepsute\n\ndata: {"stats":{"genTok":1}}\n\ndata: [DONE]\n\n')
  assert.deepEqual(events, [{ content: 'a' }, { stats: { genTok: 1 } }])
  assert.equal(error, undefined)
})

test('streamChat: zdarzenie error z backendu dociera do interfejsu jako wyjątek', async () => {
  const { events, error } = await collect('data: {"content":"a"}\n\ndata: {"error":"Ollama padła"}\n\n')
  assert.deepEqual(events, [{ content: 'a' }])
  assert.equal(error, 'Ollama padła')
})
