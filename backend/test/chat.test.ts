import { after, before, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { chunk, doneChunk, setup, sseEvents } from './helpers'

let t: Awaited<ReturnType<typeof setup>>
let token: string
const defaultReply = (_b: any, _q: any, res: any) => { res.write(chunk('Cześć')); res.end(doneChunk()) }
before(async () => { t = await setup({ FALLBACK_MODEL: 'maly:4b' }); token = await t.login() })
beforeEach(() => { t.ollama.chats = []; t.ollama.onChat = defaultReply; t.query.mock.resetCalls() })
after(() => t.close())

const user = (content: string) => ({ role: 'user', content })
const chat = (body: object) => t.request('/api/chat', { token, body })

test('strumień: treść, myślenie, statystyki i [DONE]', async () => {
  t.ollama.onChat = (_b, _q, res) => {
    res.write(JSON.stringify({ message: { role: 'assistant', content: '', thinking: 'hmm' }, done: false }) + '\n')
    res.write(chunk('Dzień '))
    res.write(chunk('dobry'))
    res.end(doneChunk())
  }
  const res = await chat({ messages: [user('hej')] })
  assert.equal(res.status, 200)
  assert.match(res.headers.get('content-type')!, /^text\/event-stream/)
  const events = sseEvents(await res.text())
  assert.deepEqual(events.slice(0, 3), [{ thinking: 'hmm' }, { content: 'Dzień ' }, { content: 'dobry' }])
  const { stats } = events[3]
  assert.equal(stats.promptTok, 12)
  assert.equal(stats.genTok, 30)
  assert.equal(stats.tps, 15)
  assert.equal(events[4], '[DONE]')
})

test('zapis rozmowy: kolejność kolumn i zaokrąglone milisekundy', async () => {
  await (await chat({ messages: [user('hej')] })).text()
  assert.equal(t.inserts().length, 1)
  const [ts, , model, question, answer, error, wall, load, promptTok, promptMs, genTok, genSec, tps, , , watts, summary] = t.inserts()[0]
  assert.ok(!Number.isNaN(Date.parse(ts as string)))
  assert.deepEqual([model, question, answer, error], ['model-a:8b', 'hej', 'Cześć', null])
  assert.ok(Number.isInteger(wall))
  assert.deepEqual([load, promptTok, promptMs, genTok, genSec, tps, watts], [8488, 12, 1, 30, 2, 15, 65])
  assert.match(summary as string, /tok\/s/)
})

test('prompt: persona trafia jako druga wiadomość systemowa', async () => {
  await (await chat({ messages: [user('hej')], system: '  Jesteś piratem ' })).text()
  const { messages, model } = t.ollama.chats[0]
  assert.equal(model, 'model-a:8b')
  assert.deepEqual(messages.map((m: any) => m.role), ['system', 'system', 'user'])
  assert.match(messages[1].content, /Jesteś piratem$/)
})

test('długa rozmowa: starsza część streszczana małym modelem, reszta w oknie', async () => {
  t.ollama.onChat = (body, q, res) => {
    if (body.stream) return defaultReply(body, q, res)
    res.end(JSON.stringify({ message: { role: 'assistant', content: 'STRESZCZENIE' }, done: true }))
  }
  await (await chat({ messages: ['1', '2', '3', '4', '5', '6'].map(user) })).text()
  const [summary, main] = t.ollama.chats
  assert.equal(summary.model, 'maly:4b')
  assert.equal(summary.messages[1].content, 'Użytkownik: 1\nUżytkownik: 2')
  assert.match(main.messages[1].content, /STRESZCZENIE$/)
  assert.deepEqual(main.messages.slice(2).map((m: any) => m.content), ['3', '4', '5', '6'])
})

test('nieudane streszczenie nie blokuje odpowiedzi', async () => {
  t.ollama.onChat = (body, q, res) => {
    if (body.stream) return defaultReply(body, q, res)
    res.statusCode = 500
    res.end('{"error":"brak pamięci"}')
  }
  const events = sseEvents(await (await chat({ messages: ['1', '2', '3', '4', '5'].map(user) })).text())
  assert.deepEqual(events[0], { content: 'Cześć' })
  assert.equal(events.at(-1), '[DONE]')
})

test('gdy model się nie ładuje, odpowiada fallback i on trafia do logu', async () => {
  t.ollama.onChat = (body, q, res) => {
    if (body.model === 'maly:4b') return defaultReply(body, q, res)
    res.statusCode = 404
    res.end('{"error":"model not found"}')
  }
  const events = sseEvents(await (await chat({ messages: [user('hej')] })).text())
  assert.deepEqual(events[0], { content: 'Cześć' })
  assert.deepEqual(t.ollama.chats.map(c => c.model), ['model-a:8b', 'maly:4b'])
  assert.equal(t.inserts()[0][2], 'maly:4b')
})

test('błąd bazy przy zapisie nie psuje odpowiedzi', async () => {
  t.query.mock.mockImplementationOnce(async () => { throw new Error('baza padła') }, 0)
  const events = sseEvents(await (await chat({ messages: [user('hej')] })).text())
  assert.equal(events.at(-1), '[DONE]')
})

test('tytuł: przycięty wynik modelu, pusty tekst 400, awaria Ollamy 503', async () => {
  t.ollama.onChat = (_b, _q, res) => res.end(JSON.stringify({ message: { role: 'assistant', content: `  ${'a'.repeat(80)}  ` }, done: true }))
  const ok = await t.request('/api/title', { token, body: { text: 'pytanie' } })
  assert.deepEqual(await ok.json(), { title: 'a'.repeat(60) })
  assert.equal((await t.request('/api/title', { token, body: { text: '  ' } })).status, 400)
  t.ollama.onChat = (_b, _q, res) => { res.statusCode = 500; res.end('{"error":"x"}') }
  assert.equal((await t.request('/api/title', { token, body: { text: 'pytanie' } })).status, 503)
})

test('health, status i models odpowiadają z listy modeli Ollamy', async () => {
  const health = (await (await t.request('/api/health')).json()) as any
  assert.deepEqual([health.status, health.modelLoaded, health.modelLoading], ['ok', true, true])
  const status = (await (await t.request('/api/status')).json()) as any
  assert.deepEqual([status.status, status.modelAvailable, status.modelLoaded], ['ok', true, false])
  const models = await (await t.request('/api/models', { token })).json()
  assert.deepEqual(models, { models: [{ name: 'model-a:8b', sizeMB: 5000 }], default: 'model-a:8b' })
})

test('długa rozmowa powyżej 100 kB nadal przechodzi', async () => {
  const messages = Array.from({ length: 60 }, () => user('ż'.repeat(5000)))
  const res = await chat({ messages })
  assert.equal(res.status, 200)
  assert.equal(sseEvents(await res.text()).at(-1), '[DONE]')
})

test('zawieszona baza nie wstrzymuje zakończenia odpowiedzi', async () => {
  t.query.mock.mockImplementationOnce(() => new Promise(() => {}), 0)
  const res = await t.request('/api/chat', { token, body: { messages: [user('hej')] }, signal: AbortSignal.timeout(2000) })
  assert.equal(sseEvents(await res.text()).at(-1), '[DONE]')
})

test('klient dostaje początek strumienia, zanim skończy się streszczanie', async () => {
  let finishSummary!: () => void
  const gate = new Promise<void>(r => { finishSummary = r })
  t.ollama.onChat = async (body, q, res) => {
    if (body.stream) return defaultReply(body, q, res)
    await gate
    res.end(JSON.stringify({ message: { role: 'assistant', content: 'S' }, done: true }))
  }
  const pending = chat({ messages: ['1', '2', '3', '4', '5'].map(user) })
  const first = await Promise.race([pending, new Promise<null>(r => setTimeout(r, 1000, null))])
  finishSummary()
  assert.ok(first, 'brak nagłówków w trakcie streszczania')
  assert.equal(sseEvents(await first.text()).at(-1), '[DONE]')
})
