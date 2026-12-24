import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const script = html.match(/<\/div>\s*<script>([\s\S]*?)<\/script>\s*<div id="root">/)[1]

// Tyle przeglądarki, ile używa skrypt ekranu startowego.
const load = ({ storage = new Map(), reducedMotion = false, blocked = false } = {}) => {
  const on = {}
  const splash = {
    shown: false,
    removed: false,
    classList: { add: () => { splash.shown = true } },
    addEventListener: (type, fn) => { on[type] = fn },
    remove: () => { splash.removed = true },
  }
  vm.runInNewContext(script, {
    document: { getElementById: () => splash },
    matchMedia: () => ({ matches: reducedMotion }),
    sessionStorage: {
      getItem: key => { if (blocked) throw new Error('zablokowane'); return storage.get(key) ?? null },
      setItem: (key, value) => { storage.set(key, value) },
    },
    addEventListener: (type, fn) => { on[type] = fn },
    removeEventListener: type => { delete on[type] },
  })
  return { splash, on }
}

test('ekran startowy: bez skryptu jest niewidoczny, a ze skryptem pokazuje się raz na sesję karty', () => {
  assert.match(html, /#splash \{ display: none;/)
  const storage = new Map()
  assert.equal(load({ storage }).splash.shown, true)
  const { splash } = load({ storage })
  assert.deepEqual([splash.shown, splash.removed], [false, true])
})

test('ekran startowy: znika po własnej animacji, po kliknięciu i po naciśnięciu klawisza', () => {
  const { splash, on } = load()
  on.animationend({ target: {} }) // skończyła się animacja jednej z warstw
  assert.equal(splash.removed, false)
  on.animationend({ target: splash })
  assert.equal(splash.removed, true)
  for (const type of ['click', 'keydown']) {
    const { splash, on } = load()
    on[type]()
    assert.deepEqual([splash.removed, on.keydown], [true, undefined], type)
  }
})

test('ekran startowy: nie pokazuje się przy ograniczonym ruchu', () => {
  const { splash } = load({ reducedMotion: true })
  assert.deepEqual([splash.shown, splash.removed], [false, true])
})

test('ekran startowy: działa, gdy przeglądarka blokuje sessionStorage', () => {
  assert.equal(load({ blocked: true }).splash.shown, true)
})
