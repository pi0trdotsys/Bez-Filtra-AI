import type { Message } from '@/types/chat'
import { locale, t } from './i18n'

export interface Conversation {
  id: string
  title: string
  createdAt: number
  updatedAt: number
  messages: Message[]
  systemPrompt?: string
  model?: string
  pinned?: boolean
}

const KEY = 'ai-chat-conversations'
const ACTIVE_KEY = 'ai-chat-active'

// Tytuł rozmowy, której nikt jeszcze nie nazwał. To wartość zapisana w przeglądarkach
// użytkowników, więc jest taka sama w każdym języku - tłumaczy ją dopiero displayTitle().
export const UNTITLED = 'Nowa rozmowa'

export const displayTitle = (title: string): string => (title === UNTITLED ? t('chat.new') : title)

export const newId = () => Math.random().toString(36).slice(2)

export function emptyConversation(): Conversation {
  const now = Date.now()
  return { id: newId(), title: UNTITLED, createdAt: now, updatedAt: now, messages: [] }
}

// Migracja starego formatu (pole `date` zamiast createdAt/updatedAt)
function normalize(c: Partial<Conversation> & { date?: string }): Conversation {
  const now = Date.now()
  return {
    id: c.id ?? newId(),
    title: c.title ?? UNTITLED,
    createdAt: c.createdAt ?? now,
    updatedAt: c.updatedAt ?? c.createdAt ?? now,
    messages: c.messages ?? [],
    systemPrompt: c.systemPrompt,
    model: c.model,
    pinned: c.pinned,
  }
}

export function loadConversations(): { conversations: Conversation[]; activeId: string } {
  try {
    const raw = localStorage.getItem(KEY)
    const parsed = raw ? (JSON.parse(raw) as Conversation[]) : []
    if (parsed.length > 0) {
      const conversations = parsed.map(normalize)
      const storedActive = localStorage.getItem(ACTIVE_KEY)
      const activeId = conversations.some(c => c.id === storedActive) ? storedActive! : conversations[0].id
      return { conversations, activeId }
    }
  } catch {
    // uszkodzony zapis - startujemy od nowa
  }
  const fresh = emptyConversation()
  return { conversations: [fresh], activeId: fresh.id }
}

export function saveConversations(conversations: Conversation[], activeId: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify(conversations))
    localStorage.setItem(ACTIVE_KEY, activeId)
  } catch {
    // brak miejsca / tryb prywatny - ignorujemy
  }
}

// Tytuł z pierwszego pytania użytkownika
export function deriveTitle(messages: Message[]): string {
  const first = messages.find(m => m.role === 'user')?.content.trim()
  if (!first) return UNTITLED
  const oneLine = first.replace(/\s+/g, ' ')
  return oneLine.length > 38 ? oneLine.slice(0, 38) + '…' : oneLine
}

// Etykieta grupy dat dla sidebara
export function dateGroup(ts: number): string {
  const d = new Date(ts)
  const today = new Date()
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const dayMs = 86400000
  const diffDays = Math.round((startOf(today) - startOf(d)) / dayMs)

  if (diffDays <= 0) return t('date.today')
  if (diffDays === 1) return t('date.yesterday')
  if (diffDays < 7) return t('date.week')
  if (diffDays < 30) return t('date.month')
  return d.toLocaleDateString(locale(), { month: 'long', year: 'numeric' })
}

export function conversationToMarkdown(conv: Conversation): string {
  const lines = [`# ${displayTitle(conv.title)}`, '']
  for (const m of conv.messages) {
    lines.push(`## ${m.role === 'user' ? t('export.user') : t('export.assistant')}`, '', m.content, '')
  }
  return lines.join('\n')
}

export function downloadConversation(conv: Conversation) {
  const blob = new Blob([conversationToMarkdown(conv)], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = ((displayTitle(conv.title) || t('export.file')).split('/').join('-').slice(0, 40) || t('export.file')) + '.md'
  a.click()
  URL.revokeObjectURL(url)
}
