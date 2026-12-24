import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { setup } from './helpers'

let t: Awaited<ReturnType<typeof setup>>
let token: string
before(async () => { t = await setup(); token = await t.login() })
after(() => t.close())

test('żądania bez body dostają 4xx zamiast 500', async () => {
  for (const [path, status] of [['/api/token', 401], ['/api/admin/login', 401], ['/api/chat', 400], ['/api/title', 400]] as const) {
    assert.equal((await t.request(path, { method: 'POST', token })).status, status, path)
  }
})

test('czat odrzuca niepoprawny kształt zapytania, zanim ruszy Ollama', async () => {
  const ok = { role: 'user', content: 'hej' }
  for (const body of [
    {}, [], { messages: 'hej' }, { messages: { length: 1 } }, { messages: [null] }, { messages: ['hej'] },
    { messages: [{ role: 'user' }] }, { messages: [{ role: 'user', content: 5 }] }, { messages: [{ content: 'x' }] },
    { messages: [ok], model: 5 }, { messages: [ok], model: null },
  ]) {
    const res = await t.request('/api/chat', { token, body })
    assert.equal(res.status, 400, JSON.stringify(body))
    assert.deepEqual(await res.json(), { error: 'Nieprawidłowe zapytanie' })
  }
  assert.equal(t.ollama.chats.length, 0)
})

test('tytuł: tekst niebędący stringiem to 400', async () => {
  for (const text of [5, ['a'], { a: 1 }, null]) {
    assert.equal((await t.request('/api/title', { token, body: { text } })).status, 400, JSON.stringify(text))
  }
})
