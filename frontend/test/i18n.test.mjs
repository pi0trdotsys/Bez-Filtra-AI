import { after, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import vm from 'node:vm'
import { createServer, parseAst, transformWithEsbuild } from 'vite'

const store = new Map()
globalThis.localStorage = {
  getItem: key => store.get(key) ?? null,
  setItem: (key, value) => { store.set(key, String(value)) },
  removeItem: key => { store.delete(key) },
}
const manifest = { href: '', setAttribute(name, value) { this[name] = value } }
globalThis.document = { documentElement: {}, title: '', querySelector: () => manifest }

const vite = await createServer({ server: { middlewareMode: true, ws: false, watch: null }, optimizeDeps: { noDiscovery: true }, appType: 'custom', logLevel: 'error' })
after(() => vite.close())
const { messages, plurals } = await vite.ssrLoadModule('/src/lib/messages.ts')
const i18n = await vite.ssrLoadModule('/src/lib/i18n.ts')
const conv = await vite.ssrLoadModule('/src/lib/conversations.ts')
const { describeModel } = await vite.ssrLoadModule('/src/lib/models.ts')
const { streamChat, fetchToken } = await vite.ssrLoadModule('/src/api/chat.ts')

beforeEach(() => { store.clear(); i18n.setLangChoice('pl') })

const POLISH = /[ąćęłńóśźż]/i
const params = text => (text.match(/\{\w+\}/g) ?? []).sort()
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')

test('słownik: te same klucze i parametry w obu językach, żadnych pustych tekstów', () => {
  assert.deepEqual(Object.keys(messages.en).sort(), Object.keys(messages.pl).sort())
  for (const key of Object.keys(messages.pl)) {
    for (const lang of ['pl', 'en']) assert.ok(messages[lang][key].trim(), `${lang}: ${key} jest pusty`)
    assert.deepEqual(params(messages.en[key]), params(messages.pl[key]), key)
    assert.doesNotMatch(messages.en[key], POLISH, key)
  }
})

test('liczba mnoga: komplet form dla każdego języka, z tymi samymi parametrami', () => {
  assert.deepEqual(Object.keys(plurals.en).sort(), Object.keys(plurals.pl).sort())
  for (const lang of ['pl', 'en']) {
    const forms = new Intl.PluralRules(lang).resolvedOptions().pluralCategories.sort()
    for (const [key, entry] of Object.entries(plurals[lang])) {
      assert.deepEqual(Object.keys(entry).sort(), forms, `${lang}: ${key}`)
      for (const text of Object.values(entry)) {
        assert.ok(text.trim(), `${lang}: ${key}`)
        assert.deepEqual(params(text), params(plurals.pl[key].other), `${lang}: ${key}`)
      }
    }
  }
  assert.deepEqual([1, 3, 5, 12, 22].map(n => i18n.plural('tokens', n)), ['token', 'tokeny', 'tokenów', 'tokenów', 'tokeny'])
  i18n.setLangChoice('en')
  assert.deepEqual([1, 2].map(n => i18n.plural('messages', n)), ['1 message', '2 messages'])
})

test('wybór: polski dla polskiej przeglądarki, angielski dla każdej innej, własny wybór wygrywa', () => {
  const from = (choice, browser) => i18n.resolveLang(choice, browser)
  assert.deepEqual(['pl', 'pl-PL', 'PL', 'en-US', 'de', 'plt', undefined].map(b => from('system', b)), ['pl', 'pl', 'pl', 'en', 'en', 'en', 'en'])
  assert.deepEqual([from('en', 'pl'), from('pl', 'en')], ['en', 'pl'])
})

test('przełącznik: działa od razu, zapamiętuje wybór i zmienia dokument', () => {
  i18n.setLangChoice('en')
  assert.deepEqual([i18n.t('chat.new'), store.get('bf-lang'), document.documentElement.lang], ['New chat', 'en', 'en'])
  assert.deepEqual([document.title, manifest.href], [messages.en['app.title'], '/manifest.en.webmanifest'])
  i18n.setLangChoice('pl')
  assert.deepEqual([i18n.t('chat.new'), document.title, manifest.href], ['Nowa rozmowa', messages.pl['app.title'], '/manifest.webmanifest'])
  i18n.setLangChoice('system')
  assert.equal(store.has('bf-lang'), false)
})

test('serwer dostaje język interfejsu przy logowaniu i w czacie', async () => {
  const seen = []
  globalThis.fetch = async (_url, init) => { seen.push(init.headers['Accept-Language']); return new Response('{"token":"t"}') }
  for (const lang of ['pl', 'en']) {
    i18n.setLangChoice(lang)
    await fetchToken('x')
    for await (const _ of streamChat([])) { /* pusty strumień */ }
  }
  assert.deepEqual(seen, ['pl', 'pl', 'en', 'en'])
})

test('dane sprzed tej zmiany: rozmowy, persona i nazwy wczytują się i zapisują bez zmian w obu językach', () => {
  const saved = [
    { id: 'a', title: 'Nowa rozmowa', createdAt: 1, updatedAt: 2, messages: [] },
    { id: 'b', title: 'Przepis na bigos', createdAt: 1, updatedAt: 2, messages: [{ id: 'm', role: 'user', content: 'Jak zrobić bigos?', createdAt: 1 }], systemPrompt: 'Jesteś kucharzem.', model: 'x', pinned: true },
  ]
  for (const lang of ['pl', 'en']) {
    store.set('ai-chat-conversations', JSON.stringify(saved))
    store.set('ai-chat-active', 'b')
    i18n.setLangChoice(lang)
    const { conversations, activeId } = conv.loadConversations()
    conv.saveConversations(conversations, activeId)
    assert.deepEqual(JSON.parse(store.get('ai-chat-conversations')), saved, lang)
    assert.equal(activeId, 'b')
  }
  // Domyślny tytuł tłumaczy się dopiero przy wyświetlaniu, a tytuły użytkownika nigdy
  assert.deepEqual(saved.map(c => conv.displayTitle(c.title)), ['New chat', 'Przepis na bigos'])
  assert.equal(conv.emptyConversation().title, 'Nowa rozmowa')
  assert.equal(conv.deriveTitle([]), 'Nowa rozmowa')
})

test('opisy modeli i eksport są w wybranym języku', () => {
  const read = () => [describeModel('dolphin3:8b').tags, describeModel('nieznany:1b').desc, conv.conversationToMarkdown({ title: 'T', messages: [{ role: 'user', content: 'a' }] })]
  assert.deepEqual(read(), [['po polsku', 'bez cenzury'], 'Model lokalny.', '# T\n\n## Ty\n\na\n'])
  i18n.setLangChoice('en')
  assert.deepEqual(read(), [['speaks Polish', 'uncensored'], 'A local model.', '# T\n\n## You\n\na\n'])
})

// ── Tekst na sztywno ─────────────────────────────────────────────────────
// Po kompilacji JSX nie ma komentarzy ani typów, a tekst i atrybuty są zwykłymi właściwościami.
const SHOWN = new Set(['children', 'title', 'placeholder', 'alt', 'label', 'aria-label', 'sub'])
const NAMES = /Bez Filtra|Qwen|Dolphin|DeepSeek|Bielik|Llama|Mistral|NullPointer Studio|Polski|English|\b(R1|Esc|GPU|CPU|tok|Wh|MB|GB|ml)\b/g // nazwy własne i jednostki
// Zapisane wartości, które z założenia zostają po polsku (tłumaczone przy wyświetlaniu)
const STORED = new Set(['Nowa rozmowa', 'przerwano przez klienta'])

async function hardcoded(source, file) {
  const { code } = await transformWithEsbuild(source, file, { jsx: 'automatic', sourcemap: false })
  const found = []
  const strings = node => {
    if (!node) return []
    if (node.type === 'Literal') return typeof node.value === 'string' ? [node.value] : []
    if (node.type === 'TemplateLiteral') return node.quasis.map(q => q.value.cooked)
    if (node.type === 'ArrayExpression') return node.elements.flatMap(strings)
    if (node.type === 'ConditionalExpression') return [...strings(node.consequent), ...strings(node.alternate)]
    if (node.type === 'LogicalExpression') return [...strings(node.left), ...strings(node.right)]
    return []
  }
  const walk = node => {
    if (!node || typeof node !== 'object') return
    if (Array.isArray(node)) return node.forEach(walk)
    if (node.type === 'Literal' || node.type === 'TemplateElement') {
      const text = node.type === 'Literal' ? node.value : node.value.cooked
      if (typeof text === 'string' && POLISH.test(text) && !STORED.has(text)) found.push(text)
    }
    if (node.type === 'Property' && SHOWN.has(node.key.name ?? node.key.value)) {
      found.push(...strings(node.value).filter(s => /\p{L}{2,}/u.test(s.replace(NAMES, ''))))
    }
    Object.values(node).forEach(walk)
  }
  walk(parseAst(code))
  return found
}

test('kod interfejsu nie ma tekstów poza słownikiem', async () => {
  // Najpierw sprawdzian samego wykrywacza
  assert.deepEqual(await hardcoded('const a = <p title="Zamknij">Hello</p> // komentarz: żółw', 'a.tsx'), ['Zamknij', 'Hello'])
  assert.deepEqual(await hardcoded('throw new Error("Błąd")', 'a.ts'), ['Błąd'])

  const src = new URL('../src/', import.meta.url)
  const files = readdirSync(src, { recursive: true }).filter(f => /\.tsx?$/.test(f) && !f.endsWith('messages.ts'))
  assert.ok(files.length > 20)
  for (const file of files) assert.deepEqual(await hardcoded(readFileSync(new URL(file, src), 'utf8'), file), [], file)
})

// ── Strony poza Reactem ──────────────────────────────────────────────────
const PAGES = ['../index.html', '../public/status/index.html', '../../maintenance/index.html', '../../redirect/index.html']
/** Zawartość znaczników `tag` w naszych własnych stronach (zawsze małymi literami). */
const inside = (html, tag) => html.split(`<${tag}>`).slice(1).map(part => part.split(`</${tag}>`)[0])

test('statyczne strony wybierają język tą samą regułą co aplikacja', () => {
  for (const page of PAGES) {
    const script = inside(read(page), 'script').find(s => s.includes("'bf-lang'"))
    for (const [stored, browser, blocked] of [[null, 'pl-PL'], [null, 'en-US'], [null, 'de'], ['en', 'pl'], ['pl', 'en'], ['x', 'pl'], ['en', 'pl', true]]) {
      const html = { lang: 'en' }
      vm.runInNewContext(script, {
        navigator: { language: browser },
        localStorage: { getItem: () => { if (blocked) throw new Error('zablokowane'); return stored } },
        document: { documentElement: html, title: '', querySelector: () => manifest },
      })
      const choice = !blocked && (stored === 'pl' || stored === 'en') ? stored : 'system'
      assert.equal(html.lang, i18n.resolveLang(choice, browser), `${page}: ${stored} / ${browser}`)
    }
  }
})

test('statyczne strony: każdy tekst ma parę pl/en, a polski jest tylko w części polskiej', () => {
  for (const page of PAGES.slice(1)) {
    const html = read(page)
    const texts = lang => [...html.matchAll(new RegExp(`<(\\w+)[^>]*data-lang="${lang}"[^>]*>([\\s\\S]*?)</\\1>`, 'g'))].map(m => m[2].trim())
    assert.ok(texts('pl').length > 0 && texts('pl').every(Boolean) && texts('en').every(Boolean), page)
    assert.equal(texts('pl').length, texts('en').length, page)
    for (const text of texts('en')) assert.doesNotMatch(text, POLISH, page)
    const allowed = [...inside(html, 'script'), ...inside(html, 'style'), ...texts('pl')]
    const rest = allowed.reduce((left, part) => left.split(part).join(''), html)
    assert.doesNotMatch(rest, POLISH, page)
  }
  const [, pl, en] = read('../public/status/index.html').match(/pl: (\{.*?\}),\s*en: (\{.*?\})/s)
  assert.deepEqual(Object.keys(vm.runInNewContext(`(${en})`)), Object.keys(vm.runInNewContext(`(${pl})`)))
})

test('tytuł strony i manifesty zgadzają się ze słownikiem', () => {
  const html = read('../index.html')
  assert.ok(html.includes(`<title>${messages.en['app.title']}</title>`))
  assert.ok(html.includes(`document.title = '${messages.pl['app.title']}'`))
  const pl = JSON.parse(read('../public/manifest.webmanifest'))
  const en = JSON.parse(read('../public/manifest.en.webmanifest'))
  assert.deepEqual({ ...en, lang: 'pl', description: pl.description }, pl)
  assert.equal(en.lang, 'en')
  assert.doesNotMatch(en.description, POLISH)
})
