import { motion, AnimatePresence } from 'framer-motion'
import { useMemo, useState } from 'react'
import { dateGroup, displayTitle, UNTITLED, type Conversation } from '@/lib/conversations'
import { t, useLanguage } from '@/lib/i18n'
import { LanguageSwitch } from './LanguageSwitch'
import { PlusIcon, ChartIcon, LogoutIcon, PinIcon, StudioMark } from './Icons'

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
  conversations: Conversation[]
  activeId: string | null
  onSelect: (id: string) => void
  onNew: () => void
  onDelete: (id: string) => void
  onRename: (id: string, title: string) => void
  onTogglePin: (id: string) => void
  onLogout: () => void
  onOpenAdmin: () => void
}

export function Sidebar({ isOpen, onClose, conversations, activeId, onSelect, onNew, onDelete, onRename, onTogglePin, onLogout, onOpenAdmin }: SidebarProps) {
  const { lang } = useLanguage()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState('')

  // Sortuj malejąco po aktywności i pogrupuj po dacie
  const groups = useMemo(() => {
    const sorted = [...conversations].sort((a, b) => b.updatedAt - a.updatedAt)
    const out: { label: string; items: Conversation[] }[] = []
    const pinned = sorted.filter(c => c.pinned)
    if (pinned.length) out.push({ label: t('chat.pinned'), items: pinned })
    for (const c of sorted.filter(c => !c.pinned)) {
      const label = dateGroup(c.updatedAt)
      let g = out.find(x => x.label === label)
      if (!g) { g = { label, items: [] }; out.push(g) }
      g.items.push(c)
    }
    return out
  }, [conversations, lang])

  const commitRename = () => {
    if (editingId) {
      const title = draft.trim()
      // Niezmieniona nazwa domyślna zostaje domyślną, więc nadal dostanie tytuł od modelu
      if (title) onRename(editingId, title === t('chat.new') ? UNTITLED : title)
    }
    setEditingId(null)
  }

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-20 md:hidden"
            style={{background:'rgba(28,24,20,0.4)'}}
          />
        )}
      </AnimatePresence>

      <motion.aside
        initial={false}
        animate={{ x: isOpen ? 0 : '-100%' }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="fixed top-0 left-0 h-full z-30 flex flex-col md:relative md:translate-x-0"
        style={{
          width: 220,
          background: 'var(--surface)',
          borderRight: '1px solid var(--border)',
        }}
      >
        <div style={{padding:'16px 14px 12px',borderBottom:'1px solid var(--border)'}}>
          <div className="flex items-center gap-2 mb-3">
            <div
              className="flex items-center justify-center"
              style={{width:22,height:22,borderRadius:7,border:'1.5px solid var(--accent)'}}
            >
              <div style={{width:6,height:6,borderRadius:'50%',background:'var(--accent)'}} />
            </div>
            <span className="serif text-base tracking-tight" style={{color:'var(--ink)',fontWeight:700}}>
              Bez Filtra
            </span>
          </div>
          <button
            onClick={onNew}
            className="w-full flex items-center gap-2 text-xs rounded-lg px-3 py-2 transition-colors"
            style={{background:'var(--surface-2)',border:'1px solid var(--border)',color:'var(--ink-soft)'}}
          >
            <PlusIcon size={13} /> {t('chat.new')}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-2">
          {conversations.length === 0 && (
            <p className="text-xs text-center mt-4" style={{color:'var(--ink-faint)'}}>{t('chat.none')}</p>
          )}
          {groups.map(group => (
            <div key={group.label} className="flex flex-col gap-0.5">
              <p className="px-2 pt-1 pb-0.5" style={{fontSize:10,letterSpacing:'0.06em',color:'var(--ink-faint)',textTransform:'uppercase'}}>
                {group.label}
              </p>
              {group.items.map(c => {
                const active = activeId === c.id
                return (
                  <div
                    key={c.id}
                    onClick={() => { if (editingId !== c.id) onSelect(c.id) }}
                    className="group w-full flex items-center gap-1 px-3 py-2.5 rounded-lg transition-colors cursor-pointer"
                    style={{
                      background: active ? 'var(--accent-soft)' : 'transparent',
                      border: active ? '1px solid var(--accent)' : '1px solid transparent',
                    }}
                  >
                    <div className="flex-1 min-w-0">
                      {editingId === c.id ? (
                        <input
                          value={draft}
                          autoFocus
                          onClick={e => e.stopPropagation()}
                          onChange={e => setDraft(e.target.value)}
                          onBlur={commitRename}
                          onKeyDown={e => {
                            if (e.key === 'Enter') commitRename()
                            if (e.key === 'Escape') setEditingId(null)
                          }}
                          className="w-full bg-transparent border-none outline-none text-xs"
                          style={{color:'var(--ink)',borderBottom:'1px solid var(--accent)'}}
                        />
                      ) : (
                        <p className="text-xs truncate" style={{color:'var(--ink-soft)'}}>{displayTitle(c.title)}</p>
                      )}
                    </div>
                    {editingId !== c.id && (
                      <div className="hover-actions flex-shrink-0 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={e => { e.stopPropagation(); onTogglePin(c.id) }}
                          aria-label={c.pinned ? t('chat.unpin') : t('chat.pin')}
                          className="flex items-center justify-center rounded-md"
                          style={{width:20,height:20,color:c.pinned ? 'var(--accent)' : 'var(--ink-faint)'}}
                        >
                          <PinIcon size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={e => { e.stopPropagation(); setEditingId(c.id); setDraft(displayTitle(c.title)) }}
                          aria-label={t('chat.rename')}
                          className="flex items-center justify-center rounded-md"
                          style={{width:20,height:20,color:'var(--ink-faint)'}}
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          onClick={e => { e.stopPropagation(); onDelete(c.id) }}
                          aria-label={t('chat.delete')}
                          className="flex items-center justify-center rounded-md"
                          style={{width:20,height:20,color:'var(--ink-faint)'}}
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                            <path d="M10 11v6M14 11v6" />
                            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                          </svg>
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          ))}
        </div>

        <div style={{padding:'10px 8px',borderTop:'1px solid var(--border)'}}>
          <button
            onClick={onOpenAdmin}
            className="w-full flex items-center gap-2 text-xs px-3 py-2 rounded-lg transition-colors mb-1.5"
            style={{color:'var(--ink-soft)',border:'1px solid var(--border)'}}
          >
            <ChartIcon size={13} /> {t('admin.open')}
          </button>
          <LanguageSwitch className="w-full mb-1.5" />
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-2 text-xs px-3 py-2 rounded-lg transition-colors"
            style={{color:'var(--ink-soft)',border:'1px solid var(--border)'}}
          >
            <LogoutIcon size={13} /> {t('chat.logout')}
          </button>
          <p className="flex items-center justify-center gap-2 pt-2.5" style={{fontSize:11,color:'var(--ink-soft)'}}>
            <StudioMark size={20} /> NullPointer Studio
          </p>
        </div>
      </motion.aside>
    </>
  )
}
