import { test } from 'node:test'
import assert from 'node:assert/strict'
import net from 'node:net'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

test('zajęty port kończy proces błędem, zamiast meldować działający backend', async () => {
  const blocker = net.createServer()
  await new Promise<void>(r => blocker.listen(0, r))
  const { port } = blocker.address() as net.AddressInfo
  const app = path.join(__dirname, '../src/app')
  const run = spawnSync(process.execPath, ['-e', `require(${JSON.stringify(app)}).startServer(${port})`], {
    encoding: 'utf8', timeout: 5000,
    env: { PATH: process.env.PATH, PGHOST: '127.0.0.1', PGPORT: '1', JWT_SECRET: 'x', OLLAMA_URL: 'http://127.0.0.1:1' },
  })
  blocker.close()
  assert.ok(!run.stdout.includes('Backend działa'), run.stdout)
  assert.equal(run.status, 1)
  assert.ok(run.stderr.includes('EADDRINUSE'), run.stderr.slice(0, 500))
})
