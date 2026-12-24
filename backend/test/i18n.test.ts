import { after, before, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { chunk, doneChunk, setup } from './helpers'
import { messages } from '../src/i18n'

let t: Awaited<ReturnType<typeof setup>>
let token: string
before(async () => { t = await setup(); token = await t.login() })
beforeEach(() => {
  t.ollama.chats = []
  t.ollama.onChat = (body, _q, res) => {
    if (body.stream) { res.write(chunk('ok')); res.end(doneChunk()) }
    else res.end(JSON.stringify({ message: { role: 'assistant', content: 'SUMMARY' }, done: true }))
  }
})
after(() => t.close())

const POLISH = /[ąćęłńóśźż]/i
const user = (content: string) => ({ role: 'user', content })
const chat = async (lang: string | undefined, body: object) => {
  await (await t.request('/api/chat', { token, body, headers: lang ? { 'Accept-Language': lang } : {} })).text()
  return t.ollama.chats
}
const wrongPassword = async (lang?: string) =>
  ((await (await t.request('/api/token', { body: { password: 'x' }, headers: lang ? { 'Accept-Language': lang } : {} })).json()) as { error: string }).error

test('słownik: oba języki mają te same klucze i żaden tekst nie jest pusty', () => {
  assert.deepEqual(Object.keys(messages.en).sort(), Object.keys(messages.pl).sort())
  for (const [lang, texts] of Object.entries(messages)) {
    for (const [key, text] of Object.entries(texts)) assert.ok(text.trim(), `${lang}.${key} jest pusty`)
  }
  for (const [key, text] of Object.entries(messages.en)) assert.doesNotMatch(text, POLISH, `en.${key}`)
})

test('błędy: język z Accept-Language, bez nagłówka polski, dla innych języków angielski', async () => {
  assert.equal(await wrongPassword('en'), 'Wrong password')
  assert.equal(await wrongPassword('en-US,en;q=0.9,pl;q=0.8'), 'Wrong password')
  assert.equal(await wrongPassword('de'), 'Wrong password')
  assert.equal(await wrongPassword('pl'), 'Nieprawidłowe hasło')
  assert.equal(await wrongPassword('pl-PL,pl;q=0.9,en;q=0.8'), 'Nieprawidłowe hasło')
  assert.equal(await wrongPassword(), 'Nieprawidłowe hasło')
})

test('limit zapytań: komunikat też jest w języku użytkownika', async () => {
  const send = () => t.request('/api/token', { ip: '192.0.2.77', body: { password: 'x' }, headers: { 'Accept-Language': 'en' } })
  for (let i = 0; i < 20; i++) await send()
  assert.deepEqual(await (await send()).json(), { error: 'Too many requests, wait a moment.' })
})

test('czat po angielsku: instrukcje dla modelu są angielskie, a persona użytkownika zostaje bez zmian', async () => {
  const persona = 'Jesteś piratem. Mów krótko.'
  const [{ messages: sent }] = await chat('en', { messages: [user('hi')], system: persona })
  assert.match(sent[0].content, /Always answer in English/)
  assert.doesNotMatch(sent[0].content, POLISH)
  assert.equal(sent[1].content, `${messages.en.promptPersona}\n${persona}`)
})

test('czat po polsku i bez nagłówka: model dostaje polskie instrukcje', async () => {
  for (const lang of ['pl', undefined]) {
    t.ollama.chats = []
    const [{ messages: sent }] = await chat(lang, { messages: [user('hej')] })
    assert.equal(sent[0].content, messages.pl.promptSystem)
  }
})

test('streszczenie i tytuł: instrukcje w języku interfejsu', async () => {
  const [summary, main] = await chat('en', { messages: ['1', '2', '3', '4', '5'].map(user) })
  assert.equal(summary.messages[0].content, messages.en.promptSummarize)
  assert.equal(summary.messages[1].content, 'User: 1')
  assert.equal(main.messages[1].content, `${messages.en.promptHistory}\nSUMMARY`)
  t.ollama.chats = []
  await t.request('/api/title', { token, body: { text: 'question' }, headers: { 'Accept-Language': 'en' } })
  assert.equal(t.ollama.chats[0].messages[0].content, messages.en.promptTitle)
})

test('odpowiedzi API nie mają tekstu na sztywno: { error: … } bierze go ze słownika', () => {
  const dir = join(process.cwd(), 'src')
  for (const file of readdirSync(dir)) {
    assert.doesNotMatch(readFileSync(join(dir, file), 'utf8'), /json\(\{ error: ['"`]/, file)
  }
})
