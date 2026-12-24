import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { LockIcon, XIcon } from './Icons'
import { formatEnergy } from '@/lib/format'
import { formatNumber, plural, t } from '@/lib/i18n'
import {
  adminLogin, hasAdminSession, clearAdminSession,
  fetchAdminConversations, fetchAdminStats,
  type ConversationLogRow, type AdminStats,
} from '@/lib/admin'

const PAGE_SIZE = 25

// Taki wpis zapisuje serwer w bazie, gdy ktoś zatrzyma odpowiedź. Wartość zostaje, tłumaczymy ją przy wyświetlaniu.
const STOPPED_BY_USER = 'przerwano przez klienta'

export function AdminPanel({ onClose }: { onClose: () => void }) {
  const [authed, setAuthed] = useState(hasAdminSession())
  const [pin, setPin] = useState('')
  const [pinError, setPinError] = useState('')
  const [loading, setLoading] = useState(false)
  const [tab, setTab] = useState<'stats' | 'logs'>('stats')

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setPinError('')
    try {
      await adminLogin(pin)
      setAuthed(true)
    } catch (err) {
      setPinError(err instanceof Error ? err.message : t('error.generic'))
    } finally {
      setLoading(false)
    }
  }

  const handleLock = () => {
    clearAdminSession()
    setAuthed(false)
    setPin('')
  }

  return (
    <motion.div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      style={{ background: 'rgba(28,24,20,0.45)' }}
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 320, damping: 30 }}
        onClick={e => e.stopPropagation()}
        className="w-full flex flex-col overflow-hidden rounded-xl"
        style={{
          maxWidth: authed ? 900 : 380,
          maxHeight: '85vh',
          background: 'var(--surface)',
          border: '1px solid var(--border-strong)', boxShadow: '0 24px 70px rgba(28,24,20,0.2)',
        }}
      >
        {!authed ? (
          <form onSubmit={handlePinSubmit} className="p-6 flex flex-col gap-4">
            <div>
              <p className="text-sm font-semibold flex items-center gap-1.5" style={{ color: 'var(--ink)' }}><LockIcon size={14} /> {t('admin.title')}</p>
              <p className="text-xs mt-1" style={{ color: 'var(--ink-soft)' }}>
                {t('admin.intro')}
              </p>
            </div>
            <input
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={e => setPin(e.target.value)}
              placeholder={t('admin.pin')}
              autoFocus
              className="w-full rounded-lg px-4 py-3 text-sm outline-none"
              style={{ background: 'var(--surface-2)', border: '1px solid var(--border-strong)', color: 'var(--ink)' }}
            />
            {pinError && <p className="text-xs" style={{ color: '#C0392B' }}>{pinError}</p>}
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={onClose} className="text-sm px-3 py-1.5 rounded-lg" style={{ color: 'var(--ink-soft)' }}>
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                disabled={loading || !pin}
                className="text-sm px-4 py-1.5 rounded-lg font-semibold disabled:opacity-40"
                style={{ background: 'var(--accent)', color: '#fff' }}
              >
                {loading ? t('admin.checking') : t('admin.enter')}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="flex items-center justify-between px-5 py-3 flex-shrink-0" style={{ borderBottom: '1px solid var(--border)' }}>
              <div className="flex items-center gap-1">
                <TabButton active={tab === 'stats'} onClick={() => setTab('stats')}>{t('admin.tabStats')}</TabButton>
                <TabButton active={tab === 'logs'} onClick={() => setTab('logs')}>{t('admin.tabChats')}</TabButton>
              </div>
              <div className="flex items-center gap-4">
                <button onClick={handleLock} className="text-xs flex items-center gap-1" style={{ color: 'var(--ink-faint)' }}><LockIcon size={13} /> {t('admin.lock')}</button>
                <button onClick={onClose} aria-label={t('common.close')} className="text-xs flex items-center gap-1" style={{ color: 'var(--ink-faint)' }}><XIcon size={14} /></button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              {tab === 'stats' ? <StatsTab /> : <LogsTab />}
            </div>
          </>
        )}
      </motion.div>
    </motion.div>
  )
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className="text-xs px-3 py-1.5 rounded-lg transition-colors"
      style={{
        background: active ? 'var(--accent-soft)' : 'transparent',
        color: active ? 'var(--ink)' : 'var(--ink-soft)',
      }}
    >
      {children}
    </button>
  )
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg px-4 py-3" style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
      <p style={{ fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--ink-faint)' }}>{label}</p>
      <p className="mt-1" style={{ fontSize: 20, fontWeight: 600, color: 'var(--ink)', fontFamily: 'ui-monospace,monospace' }}>
        {value}
      </p>
    </div>
  )
}

function StatsTab() {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [error, setError] = useState('')
  const [metric, setMetric] = useState<'count' | 'tokens' | 'energy' | 'water'>('count')

  useEffect(() => {
    fetchAdminStats().then(setStats).catch(err => setError(err instanceof Error ? err.message : t('error.generic')))
  }, [])

  if (error) return <p className="text-sm" style={{ color: '#C0392B' }}>{error}</p>
  if (!stats) return <p className="text-sm" style={{ color: 'var(--ink-soft)' }}>{t('admin.loading')}</p>

  const { totals, perModel } = stats
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label={t('admin.chats')} value={formatNumber(totals.conversations)} />
        <StatCard label={t('admin.tokens')} value={formatNumber(totals.promptTok + totals.genTok)} />
        <StatCard label={t('admin.energy')} value={formatEnergy(totals.energyKWh)} />
        <StatCard label={t('admin.water')} value={`${(totals.waterL * 1000).toFixed(0)} ml`} />
      </div>

      <div>
        <p className="text-xs mb-2" style={{ color: 'var(--ink-soft)' }}>{t('admin.perModel')}</p>
        <div className="overflow-x-auto rounded-lg" style={{ border: '1px solid var(--border)' }}>
          <table className="w-full text-xs" style={{ borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--surface-2)' }}>
                {(['model', 'chats', 'avgSpeed', 'tokens', 'energy'] as const).map(h => (
                  <th key={h} className="text-left px-3 py-2" style={{ color: 'var(--ink-faint)', fontWeight: 600 }}>{t(`admin.${h}`)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {perModel.map(m => (
                <tr key={m.model} style={{ borderTop: '1px solid var(--border)' }}>
                  <td className="px-3 py-2" style={{ color: 'var(--ink)' }}>{m.model}</td>
                  <td className="px-3 py-2" style={{ color: 'var(--ink-soft)' }}>{m.count}</td>
                  <td className="px-3 py-2" style={{ color: 'var(--ink-soft)' }}>{m.avgTps ?? '–'}</td>
                  <td className="px-3 py-2" style={{ color: 'var(--ink-soft)' }}>{formatNumber(m.totalTokens)}</td>
                  <td className="px-3 py-2" style={{ color: 'var(--ink-soft)' }}>{formatEnergy(m.energyKWh)}</td>
                </tr>
              ))}
              {perModel.length === 0 && (
                <tr><td colSpan={5} className="px-3 py-4 text-center" style={{ color: 'var(--ink-faint)' }}>{t('admin.noData')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {stats.daily.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs" style={{ color: 'var(--ink-soft)' }}>{t('admin.last14Days')}</p>
            <div className="flex gap-1">
              {(['count', 'tokens', 'energy', 'water'] as const).map(k => (
                <button key={k} onClick={() => setMetric(k)}
                  className="text-[10px] px-2 py-0.5 rounded-md"
                  style={{ background: metric === k ? 'var(--accent-soft)' : 'transparent', color: metric === k ? 'var(--ink)' : 'var(--ink-faint)' }}>
                  {t(k === 'count' ? 'admin.chats' : `admin.${k}`)}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-end gap-1" style={{ height: 64 }}>
            {stats.daily.map(d => {
              const valueOf = (m: typeof metric): number => {
                if (m === 'count') return d.count ?? 0
                if (m === 'tokens') return d.tokens ?? 0
                if (m === 'energy') return d.energyKWh ?? 0
                return (d.waterL ?? 0) * 1000
              }
              const maxOf = (x: typeof d): number => {
                if (metric === 'count') return x.count ?? 0
                if (metric === 'tokens') return x.tokens ?? 0
                if (metric === 'energy') return x.energyKWh ?? 0
                return (x.waterL ?? 0) * 1000
              }
              const val = valueOf(metric)
              const max = Math.max(...stats.daily.map(maxOf), 1)
              const label = metric === 'energy' ? formatEnergy(d.energyKWh ?? 0) : metric === 'water' ? `${((d.waterL ?? 0) * 1000).toFixed(0)} ml` : metric === 'tokens' ? `${formatNumber(d.tokens ?? 0)} tok` : t('admin.chatsShort', { n: d.count ?? 0 })
              return (
                <div key={d.date} className="flex-1 flex flex-col items-center justify-end gap-1" title={`${d.date}: ${label}`}>
                  <div
                    className="w-full rounded-sm"
                    style={{ height: `${Math.max(4, (val / max) * 52)}px`, background: 'var(--accent)' }}
                  />
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

function LogsTab() {
  const [rows, setRows] = useState<ConversationLogRow[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [q, setQ] = useState('')
  const [qDraft, setQDraft] = useState('')
  const [error, setError] = useState('')
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const maxPage = Math.max(0, Math.ceil(total / PAGE_SIZE) - 1)

  useEffect(() => {
    fetchAdminConversations({ limit: PAGE_SIZE, offset: page * PAGE_SIZE, q: q || undefined })
      .then(d => { setRows(d.rows); setTotal(d.total) })
      .catch(err => setError(err instanceof Error ? err.message : t('error.generic')))
  }, [page, q])

  const search = () => { setPage(0); setQ(qDraft.trim()) }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <input
          value={qDraft}
          onChange={e => setQDraft(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') search() }}
          placeholder={t('admin.searchPlaceholder')}
          className="flex-1 rounded-lg px-3 py-2 text-xs outline-none"
          style={{ background: 'var(--surface-2)', border: '1px solid var(--border-strong)', color: 'var(--ink)' }}
        />
        <button onClick={search} className="text-xs px-3 py-2 rounded-lg" style={{ background: 'var(--accent-soft)', color: 'var(--accent-ink)' }}>
          {t('common.search')}
        </button>
      </div>

      {error && <p className="text-sm" style={{ color: '#C0392B' }}>{error}</p>}
      <p style={{ fontSize: 11, color: 'var(--ink-faint)' }}>{plural('chats', total, formatNumber(total))}</p>

      <div className="flex flex-col gap-1.5">
        {rows.map(r => {
          const expanded = expandedId === r.id
          return (
            <div key={r.id} className="rounded-lg overflow-hidden" style={{ border: '1px solid var(--border)' }}>
              <button
                onClick={() => setExpandedId(expanded ? null : r.id)}
                className="w-full text-left px-3 py-2 flex items-center gap-2"
                style={{ background: 'var(--surface-2)' }}
              >
                <span style={{ fontSize: 10, color: 'var(--ink-faint)', fontFamily: 'ui-monospace,monospace', whiteSpace: 'nowrap' }}>
                  {r.ts.replace('T', ' ').replace(/\..*/, '')}
                </span>
                <span style={{ fontSize: 10, color: 'rgb(var(--accent-rgb))', whiteSpace: 'nowrap' }}>{r.model}</span>
                <span className="truncate flex-1" style={{ fontSize: 12, color: 'var(--ink-soft)' }}>{r.question}</span>
                {r.tps != null && <span style={{ fontSize: 10, color: 'var(--ink-faint)', flexShrink: 0 }}>{r.tps} tok/s</span>}
              </button>
              {expanded && (
                <div className="px-3 py-3" style={{ borderTop: '1px solid var(--border)' }}>
                  <p style={{ fontSize: 11, color: 'var(--ink-faint)', marginBottom: 4 }}>{t('admin.question')}</p>
                  <p className="whitespace-pre-wrap" style={{ fontSize: 12, color: 'var(--ink)', marginBottom: 10 }}>{r.question}</p>
                  <p style={{ fontSize: 11, color: 'var(--ink-faint)', marginBottom: 4 }}>{t('admin.answer')}</p>
                  <p className="whitespace-pre-wrap" style={{ fontSize: 12, color: 'var(--ink)' }}>
                    {r.answer || (r.error ? t('admin.errorTag', { error: r.error === STOPPED_BY_USER ? t('admin.stoppedByUser') : r.error }) : t('admin.noAnswer'))}
                  </p>
                  {r.tps != null && (
                    <p className="mt-3" style={{ fontSize: 10, color: 'var(--ink-faint)', fontFamily: 'ui-monospace,monospace' }}>
                      {r.promptTok}→{r.genTok} tok · {r.tps} tok/s
                      {r.wallMs != null && ` · ${(r.wallMs / 1000).toFixed(1)}s`}
                      {r.energyKWh != null && ` · ${(r.energyKWh * 1000).toFixed(2)} Wh`}
                    </p>
                  )}
                </div>
              )}
            </div>
          )
        })}
        {rows.length === 0 && !error && (
          <p className="text-xs text-center py-6" style={{ color: 'var(--ink-faint)' }}>{t('common.noResults')}</p>
        )}
      </div>

      {maxPage > 0 && (
        <div className="flex items-center justify-center gap-3 mt-1">
          <button disabled={page === 0} onClick={() => setPage(p => p - 1)} className="text-xs px-2 py-1 disabled:opacity-30" style={{ color: 'var(--ink-soft)' }}>
            {t('admin.previous')}
          </button>
          <span style={{ fontSize: 11, color: 'var(--ink-faint)' }}>{page + 1} / {maxPage + 1}</span>
          <button disabled={page >= maxPage} onClick={() => setPage(p => p + 1)} className="text-xs px-2 py-1 disabled:opacity-30" style={{ color: 'var(--ink-soft)' }}>
            {t('admin.next')}
          </button>
        </div>
      )}
    </div>
  )
}
