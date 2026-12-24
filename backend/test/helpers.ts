// Wspólne zaplecze testów. Każdy plik *.test.ts działa w osobnym procesie
// (node --test), więc env ustawiony tutaj nie przecieka między plikami.
// Ollama to lokalny serwer HTTP mówiący jej protokołem (NDJSON), a Postgres to
// podmienione pool.query - testy nigdy nie wychodzą poza 127.0.0.1.
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { mock } from 'node:test'

export const PASSWORD = 'haslo-testowe'
export const PIN = '4321'
export const SECRET = 'sekret-testowy-wystarczajaco-dlugi-1234567890'

type OllamaHandler = (body: any, req: http.IncomingMessage, res: http.ServerResponse) => void

export const chunk = (content: string) => JSON.stringify({ message: { role: 'assistant', content }, done: false }) + '\n'
export const doneChunk = (extra: object = {}) =>
  JSON.stringify({
    message: { role: 'assistant', content: '' }, done: true,
    load_duration: 8487523560, prompt_eval_count: 12, prompt_eval_duration: 1234567,
    eval_count: 30, eval_duration: 2e9, ...extra,
  }) + '\n'

/** Atrapa Ollamy: zapamiętuje zapytania, a odpowiedź na /api/chat jest podmienialna. */
export class FakeOllama {
  chats: any[] = []
  models: { name: string; size?: number }[] = [{ name: 'model-a:8b', size: 5e9 }]
  onChat: OllamaHandler = (_b, _q, res) => { res.write(chunk('Cześć')); res.end(doneChunk()) }
  server = http.createServer((req, res) => {
    let raw = ''
    req.on('data', d => (raw += d))
    req.on('end', () => {
      const json = (o: object) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)) }
      if (req.url === '/api/tags') return json({ models: this.models })
      if (req.url === '/api/ps') return json({ models: [] })
      const body = JSON.parse(raw || '{}')
      this.chats.push(body)
      this.onChat(body, req, res)
    })
  })
}

export const listen = async (server: http.Server): Promise<string> => {
  if (!server.listening) await new Promise<void>(r => server.listen(0, '127.0.0.1', r))
  server.unref() // nieudany before() nie może zawiesić procesu na otwartym serwerze
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`
}

export async function setup(env: Record<string, string | undefined> = {}) {
  const ollama = new FakeOllama()
  const defaults = {
    OLLAMA_URL: await listen(ollama.server),
    JWT_SECRET: SECRET, ACCESS_PASSWORD: PASSWORD, ADMIN_PIN: PIN,
    DEFAULT_MODEL: 'model-a:8b', FALLBACK_MODEL: '', MAX_CONTEXT_MESSAGES: '4',
    // Gdyby coś ominęło atrapę pool.query, ma trafić w zamknięty port lokalny.
    PGHOST: '127.0.0.1', PGPORT: '1',
  }
  for (const [k, v] of Object.entries({ ...defaults, ...env })) {
    if (v === undefined) delete process.env[k]
    else process.env[k] = v
  }
  mock.method(console, 'log', () => {}) // log żądań zaśmieca raport testów

  // Import dopiero po ustawieniu env - moduły czytają go przy ładowaniu.
  const { app } = await import('../src/app')
  const { pool } = await import('../src/db')
  const query = mock.method(pool, 'query', async (..._args: any[]): Promise<any> => ({ rows: [] }))
  const server = http.createServer(app)
  const url = await listen(server)

  let ip = 0
  /** Domyślnie każde żądanie idzie z innego adresu, żeby limiter nie mieszał w testach. */
  const request = (path: string, init: { method?: string; token?: string; body?: unknown; raw?: string; ip?: string; headers?: Record<string, string>; signal?: AbortSignal } = {}) =>
    fetch(url + path, {
      method: init.method ?? (init.body !== undefined || init.raw !== undefined ? 'POST' : 'GET'),
      headers: {
        'X-Forwarded-For': init.ip ?? `10.0.${ip >> 8}.${ip++ & 255}`,
        ...(init.body !== undefined || init.raw !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
        ...init.headers,
      },
      body: init.raw ?? (init.body !== undefined ? JSON.stringify(init.body) : undefined),
      signal: init.signal,
    })
  const login = async () => ((await (await request('/api/token', { body: { password: PASSWORD } })).json()) as { token: string }).token

  /** Parametry wszystkich dotychczasowych INSERT-ów do conversation_logs. */
  const inserts = () => query.mock.calls.filter(c => String(c.arguments[0]).includes('INSERT')).map(c => c.arguments[1] as unknown[])

  const close = () => {
    for (const s of [server, ollama.server]) { s.closeAllConnections(); s.close() }
  }
  return { ollama, query, request, login, inserts, close, url }
}

/** Zdarzenia `data:` ze strumienia SSE; [DONE] zostaje jako string. */
export const sseEvents = (text: string): any[] =>
  text.split('\n').filter(l => l.startsWith('data: ')).map(l => (l === 'data: [DONE]' ? '[DONE]' : JSON.parse(l.slice(6))))

export async function waitFor(cond: () => boolean, what: string, ms = 2000) {
  const end = Date.now() + ms
  while (!cond()) {
    if (Date.now() > end) throw new Error(`nie doczekano się: ${what}`)
    await new Promise(r => setTimeout(r, 10))
  }
}
