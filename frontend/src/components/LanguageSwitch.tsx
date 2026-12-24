import { setLangChoice, t, useLanguage, type LangChoice } from '@/lib/i18n'
import { GlobeIcon } from './Icons'

export function LanguageSwitch({ className = '' }: { className?: string }) {
  const { choice } = useLanguage()
  const option = { background: 'var(--surface)', color: 'var(--ink)' }
  return (
    <label
      className={`relative flex items-center text-xs rounded-lg ${className}`}
      style={{ color: 'var(--ink-soft)', border: '1px solid var(--border)' }}
    >
      <span className="absolute left-3 pointer-events-none"><GlobeIcon size={13} /></span>
      <select
        value={choice}
        onChange={e => setLangChoice(e.target.value as LangChoice)}
        aria-label={t('lang.label')}
        className="w-full appearance-none bg-transparent cursor-pointer rounded-lg py-2 pr-7"
        style={{ paddingLeft: 33, color: 'inherit' }}
      >
        <option value="system" style={option}>{t('lang.system')}</option>
        <option value="pl" lang="pl" style={option}>Polski</option>
        <option value="en" lang="en" style={option}>English</option>
      </select>
      <svg className="absolute right-3 pointer-events-none" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.5 }} aria-hidden="true">
        <polyline points="6 9 12 15 18 9" />
      </svg>
    </label>
  )
}
