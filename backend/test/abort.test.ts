import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { chunk, setup, sseEvents, waitFor } from './helpers'

let t: Awaited<ReturnType<typeof setup>>
before(async () => { t = await setup() })
after(() => t.close())

test('przerwanie przez klienta w trakcie odpowiedzi zatrzymuje generację w Ollamie', async () => {
  let ollamaClosed = false
  t.ollama.onChat = (_b, _q, res) => {
    res.on('close', () => { ollamaClosed = true })
    res.write(chunk('początek'))
  }
  const ctrl = new AbortController()
  const res = await t.request('/api/chat', { token: await t.login(), body: { messages: [{ role: 'user', content: 'hej' }] }, signal: ctrl.signal })
  const reader = res.body!.getReader()
  let got = ''
  while (!got.includes('początek')) got += new TextDecoder().decode((await reader.read()).value)
  ctrl.abort()
  await waitFor(() => ollamaClosed, 'zerwanie połączenia z Ollamą')
  await waitFor(() => t.inserts().length === 1, 'zapis przerwanej rozmowy')
  assert.deepEqual(t.inserts()[0].slice(3, 6), ['hej', 'początek', 'przerwano przez klienta'])
})

test('przerwanie zanim model zacznie odpowiadać też zwalnia Ollamę', async () => {
  let ollamaAsked = false
  let ollamaClosed = false
  t.query.mock.resetCalls()
  t.ollama.onChat = (_b, _q, res) => {
    ollamaAsked = true
    res.on('close', () => { ollamaClosed = true })
  }
  const ctrl = new AbortController()
  const res = await t.request('/api/chat', { token: await t.login(), body: { messages: [{ role: 'user', content: 'hej' }] }, signal: ctrl.signal })
  await waitFor(() => ollamaAsked, 'zapytanie do Ollamy')
  void res.body!.cancel().catch(() => {})
  ctrl.abort()
  await waitFor(() => ollamaClosed, 'zerwanie połączenia z Ollamą')
  await waitFor(() => t.inserts().length === 1, 'zapis przerwanej rozmowy')
  assert.equal(t.inserts()[0][5], 'przerwano przez klienta')
})

test('awaria Ollamy w trakcie odpowiedzi to błąd dla klienta, a nie "przerwano przez klienta"', async () => {
  t.query.mock.resetCalls()
  t.ollama.onChat = (_b, _q, res) => {
    res.write(chunk('początek'))
    setTimeout(() => res.destroy(), 100)
  }
  const res = await t.request('/api/chat', { token: await t.login(), body: { messages: [{ role: 'user', content: 'hej' }] } })
  const events = sseEvents(await res.text())
  assert.deepEqual(events[0], { content: 'początek' })
  assert.ok(events[1]?.error, 'klient powinien dostać zdarzenie error')
  assert.notEqual(t.inserts()[0][5], 'przerwano przez klienta')
})

test('przerwanie w trakcie streszczania nie uruchamia już właściwej generacji', async () => {
  t.query.mock.resetCalls()
  t.ollama.chats = []
  t.ollama.onChat = () => {} // streszczenie "liczy się" bez końca
  const ctrl = new AbortController()
  const pending = t.request('/api/chat', {
    token: await t.login(), signal: ctrl.signal,
    body: { messages: ['1', '2', '3', '4', '5'].map(content => ({ role: 'user', content })) },
  }).then(r => r.text()).catch(() => {})
  await waitFor(() => t.ollama.chats.length === 1, 'zapytanie o streszczenie')
  ctrl.abort()
  await pending
  await waitFor(() => t.inserts().length === 1, 'zapis przerwanej rozmowy')
  assert.equal(t.inserts()[0][5], 'przerwano przez klienta')
  assert.equal(t.ollama.chats.length, 1)
})
