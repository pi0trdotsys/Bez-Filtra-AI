import type { Message, TokenResponse, ChatEvent, MessageStats } from '@/types/chat'
import { notifyUnauthorized } from '@/lib/session'
import { langHeader, t } from '@/lib/i18n'

const getToken = () => localStorage.getItem('token')

export async function fetchToken(password: string): Promise<string> {
  const res = await fetch('/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...langHeader() },
    body: JSON.stringify({ password }),
  })
  if (!res.ok) throw new Error(t('login.wrongPassword'))
  const data: TokenResponse = await res.json()
  return data.token
}

export async function* streamChat(messages: Message[], opts: { model?: string; system?: string; signal?: AbortSignal } = {}): AsyncGenerator<ChatEvent> {
  const { model, system, signal } = opts
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...langHeader(),
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify({
      messages: messages.map(({ role, content }) => ({ role, content })),
      ...(model ? { model } : {}),
      ...(system ? { system } : {}),
    }),
    signal,
  })

  if (res.status === 401) {
    notifyUnauthorized()
    throw new Error(t('error.sessionExpired'))
  }
  if (!res.ok) throw new Error(t('error.request'))

  const reader = res.body!.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? '' // ostatni fragment może być niekompletny

    for (const line of lines) {
      if (!line.startsWith('data: ')) continue
      const data = line.slice(6)
      if (data === '[DONE]') return
      let parsed: { content?: string; thinking?: string; error?: string; stats?: MessageStats }
      try {
        parsed = JSON.parse(data)
      } catch {
        continue // pomiń niepoprawne linie
      }
      if (parsed.error) throw new Error(parsed.error)
      if (parsed.content) yield { content: parsed.content }
      if (parsed.thinking) yield { thinking: parsed.thinking }
      if (parsed.stats) yield { stats: parsed.stats }
    }
  }
}
