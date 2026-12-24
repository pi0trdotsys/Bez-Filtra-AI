import { useSyncExternalStore } from 'react'
import { messages, plurals, type Lang, type MessageKey, type PluralKey } from './messages'

export type { Lang, MessageKey }
export type LangChoice = 'system' | Lang

// Ten sam klucz i ta sama reguła są w index.html, status/index.html i maintenance/index.html,
// bo tamte strony ustawiają język, zanim wczyta się aplikacja (albo w ogóle bez niej).
const KEY = 'bf-lang'

export function readLangChoice(): LangChoice {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'pl' || v === 'en' ? v : 'system'
  } catch { return 'system' }
}

// Polski dla polskiej przeglądarki, angielski dla każdej innej.
export function resolveLang(choice: LangChoice, browserLang: string | undefined): Lang {
  if (choice !== 'system') return choice
  return /^pl\b/i.test(browserLang ?? '') ? 'pl' : 'en'
}

const browserLang = () => (typeof navigator === 'undefined' ? undefined : navigator.language)

let choice = readLangChoice()
let lang = resolveLang(choice, browserLang())
const listeners = new Set<() => void>()

function applyToDocument() {
  document.documentElement.lang = lang
  document.title = t('app.title')
  document.querySelector('link[rel="manifest"]')?.setAttribute('href', lang === 'pl' ? '/manifest.webmanifest' : '/manifest.en.webmanifest')
}

function update(next: LangChoice) {
  choice = next
  lang = resolveLang(choice, browserLang())
  applyToDocument()
  listeners.forEach(fn => fn())
}

export function setLangChoice(next: LangChoice) {
  try {
    if (next === 'system') localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, next)
  } catch { /* tryb prywatny - wybór działa do zamknięcia karty */ }
  update(next)
}

export function startLanguage() {
  applyToDocument()
  window.addEventListener('languagechange', () => { if (choice === 'system') update('system') })
}

export const getLang = (): Lang => lang

const fill = (text: string, params?: Record<string, string | number>) =>
  params ? text.replace(/\{(\w+)\}/g, (all, name) => (name in params ? String(params[name]) : all)) : text

export const t = (key: MessageKey, params?: Record<string, string | number>): string => fill(messages[lang][key], params)

export function plural(key: PluralKey, n: number, shown: string | number = n): string {
  const forms = plurals[lang][key]
  return fill(forms[new Intl.PluralRules(lang).select(n)] ?? forms.other, { n: shown })
}

// Regionalna odmiana z przeglądarki (np. en-US), jeśli pasuje do języka interfejsu.
export function locale(): string {
  const own = browserLang()
  if (own?.toLowerCase().startsWith(lang)) return own
  return lang === 'pl' ? 'pl-PL' : 'en-GB'
}

export const formatNumber = (n: number): string => n.toLocaleString(locale())

// Serwer odpowiada błędami i układa instrukcje dla modelu w języku z tego nagłówka.
export const langHeader = () => ({ 'Accept-Language': lang })

const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } }

// Wywołanie w App odświeża całe drzewo po zmianie języka (nic tu nie używa React.memo).
// Gdzie tekst trafia do useMemo, język musi być na liście zależności.
export function useLanguage(): { lang: Lang; choice: LangChoice } {
  useSyncExternalStore(subscribe, () => `${choice}/${lang}`)
  return { lang, choice }
}
