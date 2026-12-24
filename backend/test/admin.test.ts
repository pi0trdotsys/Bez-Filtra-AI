import { after, before, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import jwt from 'jsonwebtoken'
import { SECRET, setup } from './helpers'

let t: Awaited<ReturnType<typeof setup>>
const token = jwt.sign({ admin: true }, SECRET)
before(async () => { t = await setup() })
beforeEach(() => t.query.mock.resetCalls())
after(() => t.close())

const get = (qs: string) => t.request(`/api/admin/conversations${qs}`, { token })
const lastCall = () => t.query.mock.calls.at(-1)!.arguments as [string, unknown[]]

test('rozmowy: domyślne stronicowanie i przycinanie zakresu', async () => {
  for (const [qs, expected] of [
    ['', [50, 0]], ['?limit=1000&offset=30', [200, 30]], ['?limit=-5&offset=-5', [1, 0]], ['?limit=abc&offset=abc', [50, 0]],
  ] as const) {
    assert.equal((await get(qs)).status, 200)
    assert.deepEqual(lastCall()[1], expected, qs)
  }
})

test('rozmowy: filtry idą jako parametry, nigdy do treści SQL', async () => {
  const evil = "x'; DROP TABLE logi; --"
  await get(`?q=${encodeURIComponent(evil)}&model=${encodeURIComponent(evil)}`)
  const [sql, params] = lastCall()
  assert.ok(!sql.includes('DROP'))
  assert.match(sql, /question ILIKE \$1 OR answer ILIKE \$1/)
  assert.match(sql, /model = \$2/)
  assert.match(sql, /LIMIT \$3 OFFSET \$4/)
  assert.deepEqual(params, [`%${evil}%`, evil, 50, 0])
})

test('rozmowy: zwraca wiersze i łączną liczbę', async () => {
  t.query.mock.mockImplementationOnce(async () => ({ rows: [{ n: 7 }] }), 0)
  t.query.mock.mockImplementationOnce(async () => ({ rows: [{ id: 1, question: 'q' }] }), 1)
  assert.deepEqual(await (await get('')).json(), { rows: [{ id: 1, question: 'q' }], total: 7 })
})

test('panel przy niedostępnej bazie daje 503 bez szczegółów błędu', async () => {
  for (const path of ['/api/admin/conversations', '/api/admin/stats']) {
    t.query.mock.resetCalls()
    t.query.mock.mockImplementationOnce(async () => { throw new Error('connect ECONNREFUSED 10.1.2.3:5432') }, 0)
    const res = await t.request(path, { token })
    assert.equal(res.status, 503)
    assert.deepEqual(await res.json(), { error: 'Baza niedostępna' })
  }
})

test('rozmowy: ułamkowe i nieskończone stronicowanie trafia do bazy jako liczby całkowite', async () => {
  assert.equal((await get('?limit=10.5&offset=2.7')).status, 200)
  assert.deepEqual(lastCall()[1], [10, 2])
  await get('?limit=Infinity&offset=Infinity')
  assert.ok((lastCall()[1] as number[]).every(Number.isSafeInteger), String(lastCall()[1]))
})

test('rozmowy: znaki specjalne LIKE są szukane dosłownie', async () => {
  await get(`?q=${encodeURIComponent('50% a_b c\\d')}`)
  assert.equal(lastCall()[1][0], '%50\\% a\\_b c\\\\d%')
})
