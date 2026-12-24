import { after, before, mock, test } from 'node:test'
import assert from 'node:assert/strict'
import net from 'node:net'
import type http from 'node:http'
import { SECRET, listen } from './helpers'

// Tu działa prawdziwy klient pg - naprzeciwko stoi minimalna atrapa serwera
// Postgresa (protokół v3: hasło jawnym tekstem, potem OK na każde zapytanie).
const PASSWORD = 'a/b@c:d?e#f%20'
const seen = { passwords: [] as string[], queries: [] as string[] }
const msg = (type: string, body: Buffer) => {
  const len = Buffer.alloc(4)
  len.writeInt32BE(body.length + 4)
  return Buffer.concat([Buffer.from(type), len, body])
}
const READY = msg('Z', Buffer.from('I'))

const fakePg = net.createServer(sock => {
  let started = false
  sock.on('error', () => {})
  sock.on('data', (data: Buffer) => {
    if (!started) {
      started = true
      sock.write(msg('R', Buffer.from([0, 0, 0, 3])))
      return
    }
    const type = String.fromCharCode(data[0])
    const text = data.subarray(5, data.length - 1).toString()
    if (type === 'p') {
      seen.passwords.push(text)
      sock.write(Buffer.concat([msg('R', Buffer.from([0, 0, 0, 0])), READY]))
    } else if (type === 'Q') {
      seen.queries.push(text)
      sock.write(Buffer.concat([msg('C', Buffer.from('CREATE TABLE\0')), READY]))
    }
  })
})

let port: number
let server: http.Server | undefined
before(async () => {
  // Zajmij i zwolnij port, żeby Postgres mógł "wstać" później pod znanym adresem.
  await new Promise<void>(r => fakePg.listen(0, '127.0.0.1', r))
  port = (fakePg.address() as net.AddressInfo).port
  await new Promise(r => fakePg.close(r))
  Object.assign(process.env, {
    PGHOST: '127.0.0.1', PGPORT: String(port), PGUSER: 'u', PGDATABASE: 'd', PGPASSWORD: PASSWORD,
    JWT_SECRET: SECRET, ACCESS_PASSWORD: 'x', OLLAMA_URL: 'http://127.0.0.1:1',
  })
  mock.method(console, 'log', () => {})
})
after(async () => {
  const { pool } = await import('../src/db')
  await pool.end()
  server?.closeAllConnections()
  server?.close()
  fakePg.close()
})

test('initDb poddaje się po zadanej liczbie prób', async () => {
  const { initDb } = await import('../src/db')
  await assert.rejects(initDb(2, 1), /ECONNREFUSED/)
})

test('serwer odpowiada od razu mimo martwego Postgresa, a tabela powstaje, gdy baza wstanie', async () => {
  const { startServer } = await import('../src/app')
  server = startServer(0)
  const url = await listen(server)
  const res = await fetch(`${url}/api/token`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"password":"x"}' })
  assert.equal(res.status, 200)
  assert.equal(seen.queries.length, 0)

  await new Promise<void>(r => fakePg.listen(port, '127.0.0.1', r))
  for (let i = 0; i < 100 && !seen.queries.length; i++) await new Promise(r => setTimeout(r, 50))
  assert.match(seen.queries[0], /CREATE TABLE IF NOT EXISTS conversation_logs/)
})

test('hasło ze znakami specjalnymi URL-a dociera do Postgresa bez zmian', () => {
  assert.deepEqual(seen.passwords, [PASSWORD])
})
