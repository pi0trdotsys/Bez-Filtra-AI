// Kuratorskie opisy modeli - krótko, prosto, do czego się nadaje.
// Dopasowanie po prefiksie nazwy (np. "llama3.1:8b" -> "llama3.1").
import { notifyUnauthorized } from './session'
import { langHeader, t } from './i18n'
import type { MessageKey } from './messages'

export interface ModelMeta {
  label: string
  desc: string
  tags: string[]
  greeting: string
  icon: string
  // "R,G,B" - używane jako rgba(var(--accent-rgb), alpha) w całym UI,
  // żeby subtelny akcent koloru zmieniał się razem z wybranym modelem.
  accentRgb: string
}

// Opis i powitanie są w lib/messages.ts pod model.<id>.desc i model.<id>.greeting.
type ModelId = { [K in MessageKey]: K extends `model.${infer Id}.desc` ? Id : never }[MessageKey]
type TagId = { [K in MessageKey]: K extends `tag.${infer Id}` ? Id : never }[MessageKey]

interface ModelRule {
  id: ModelId
  match: string
  label: string
  tags: TagId[]
  icon: string
  accentRgb: string
}

// Kolory rodzin modeli - stonowane, „drukowe" (używane wyłącznie jako mała
// kropka/odznaka modelu, nie jako tint całego UI):
const OCHRA = '204,94,35'   // Qwen
const TEAL = '19,124,110'   // Dolphin
const BRICK = '177,60,45'   // DeepSeek
const GOLD = '178,124,26'   // Bielik
const BROWN = '150,100,60'  // Llama
const STEEL = '58,96,143'   // Mistral

const RULES: ModelRule[] = [
  {
    id: 'qwen3-8b',
    match: 'huihui_ai/qwen3-abliterated:8b',
    label: 'Qwen 3 (8B)',
    tags: ['recommended', 'uncensored'],
    icon: 'sparkles',
    accentRgb: OCHRA,
  },
  {
    id: 'qwen3-4b',
    match: 'huihui_ai/qwen3-abliterated:4b',
    label: 'Qwen 3 (4B)',
    tags: ['fast', 'uncensored'],
    icon: 'bolt',
    accentRgb: OCHRA,
  },
  {
    id: 'qwen3-14b',
    match: 'huihui_ai/qwen3-abliterated:14b',
    label: 'Qwen 3 (14B)',
    tags: ['smartest', 'uncensored'],
    icon: 'cpu',
    accentRgb: OCHRA,
  },
  {
    id: 'qwen3-32b',
    match: 'huihui_ai/qwen3-abliterated:32b',
    label: 'Qwen 3 (32B)',
    tags: ['smartest', 'uncensored'],
    icon: 'cpu',
    accentRgb: OCHRA,
  },
  {
    id: 'qwen3',
    match: 'huihui_ai/qwen3-abliterated',
    label: 'Qwen 3',
    tags: ['uncensored'],
    icon: 'sparkles',
    accentRgb: OCHRA,
  },
  {
    id: 'dolphin3-abliterated',
    match: 'huihui_ai/dolphin3-abliterated',
    label: 'Dolphin 3',
    tags: ['polish', 'uncensored'],
    icon: 'waves',
    accentRgb: TEAL,
  },
  {
    id: 'dolphin3',
    match: 'dolphin3',
    label: 'Dolphin 3',
    tags: ['polish', 'uncensored'],
    icon: 'waves',
    accentRgb: TEAL,
  },
  {
    id: 'deepseek-r1',
    match: 'huihui_ai/deepseek-r1-abliterated',
    label: 'DeepSeek R1',
    tags: ['reasoning', 'uncensored'],
    icon: 'flame',
    accentRgb: BRICK,
  },
  {
    id: 'qwen2.5-14b',
    match: 'huihui_ai/qwen2.5-abliterate:14b',
    label: 'Qwen 2.5 (14B)',
    tags: ['uncensored'],
    icon: 'cpu',
    accentRgb: OCHRA,
  },
  {
    id: 'qwen2.5',
    match: 'huihui_ai/qwen2.5-abliterate',
    label: 'Qwen 2.5',
    tags: ['uncensored'],
    icon: 'cpu',
    accentRgb: OCHRA,
  },
  {
    id: 'bielik-4.5b',
    match: 'speakleash/bielik-4.5b',
    label: 'Bielik 4.5B',
    tags: ['polish', 'fast'],
    icon: 'feather',
    accentRgb: GOLD,
  },
  {
    id: 'bielik-11b',
    match: 'speakleash/bielik',
    label: 'Bielik 11B',
    tags: ['polish'],
    icon: 'feather',
    accentRgb: GOLD,
  },
  {
    id: 'bielik',
    match: 'bielik',
    label: 'Bielik',
    tags: ['polish'],
    icon: 'feather',
    accentRgb: GOLD,
  },
  {
    id: 'llama3.1',
    match: 'llama3.1',
    label: 'Llama 3.1',
    tags: ['factual'],
    icon: 'layers',
    accentRgb: BROWN,
  },
  {
    id: 'llama3',
    match: 'llama3',
    label: 'Llama 3',
    tags: ['general'],
    icon: 'layers',
    accentRgb: BROWN,
  },
  {
    id: 'qwen',
    match: 'qwen',
    label: 'Qwen',
    tags: ['code', 'maths'],
    icon: 'cpu',
    accentRgb: OCHRA,
  },
  {
    id: 'mistral',
    match: 'mistral',
    label: 'Mistral',
    tags: ['fast'],
    icon: 'wind',
    accentRgb: STEEL,
  },
]

const FALLBACK_RULE: ModelRule = { id: 'other', match: '', label: '', tags: [], icon: 'bot', accentRgb: OCHRA }

export function describeModel(name: string): ModelMeta {
  const rule = RULES.find(r => name.toLowerCase().startsWith(r.match.toLowerCase())) ?? FALLBACK_RULE
  return {
    label: rule.label || name,
    desc: t(`model.${rule.id}.desc`),
    greeting: t(`model.${rule.id}.greeting`),
    tags: rule.tags.map(tag => t(`tag.${tag}`)),
    icon: rule.icon,
    accentRgb: rule.accentRgb,
  }
}

export interface ModelEntry {
  name: string
  sizeMB: number
}

export async function fetchModels(): Promise<{ models: ModelEntry[]; default: string }> {
  const res = await fetch('/api/models', {
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}`, ...langHeader() },
  })
  if (res.status === 401) {
    notifyUnauthorized()
    throw new Error(t('error.sessionExpired'))
  }
  if (!res.ok) throw new Error(t('error.models'))
  return res.json()
}
