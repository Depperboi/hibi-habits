import { memo, useMemo, useState, type FormEvent } from 'react'
import type { DateKey, SessionEntry } from '../types/habit'
import { formatRelativeDateHeading } from '../utils/date'
import { formatDurationCompact, formatTimeOfDay } from '../utils/format'
import { PlusIcon, TrashIcon } from './Icons'

interface SessionLogProps {
  idPrefix: string
  title?: string
  sessions: SessionEntry[]
  todayKey: DateKey
  emptyMessage: string
  notePlaceholder?: string
  quickNotes?: readonly string[]
  onDeleteSession: (id: string) => void
  onAddManualSession?: (minutes: number, note?: string) => void
}

interface DayGroup {
  dateKey: DateKey
  totalMs: number
  items: SessionEntry[]
}

function toggleManualTag(current: string, tag: string): string {
  const parts = current
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)
  const lower = tag.toLowerCase()
  const next = parts.some((p) => p.toLowerCase() === lower)
    ? parts.filter((p) => p.toLowerCase() !== lower)
    : [...parts, tag]
  const joined = next.join(', ')
  return joined.length <= 80 ? joined : current
}

function hasManualTag(current: string, tag: string): boolean {
  const lower = tag.toLowerCase()
  return current
    .split(',')
    .map((p) => p.trim().toLowerCase())
    .includes(lower)
}

export const SessionLog = memo(function SessionLog({
  idPrefix,
  title = 'Session Log',
  sessions,
  todayKey,
  emptyMessage,
  notePlaceholder = 'Optional note',
  quickNotes,
  onDeleteSession,
  onAddManualSession,
}: SessionLogProps) {
  const [showManual, setShowManual] = useState(false)
  const [manualMinutes, setManualMinutes] = useState('25')
  const [manualNote, setManualNote] = useState('')
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)

  const groups = useMemo<DayGroup[]>(() => {
    const map = new Map<DateKey, DayGroup>()
    for (const session of sessions) {
      let group = map.get(session.dateKey)
      if (!group) {
        group = { dateKey: session.dateKey, totalMs: 0, items: [] }
        map.set(session.dateKey, group)
      }
      group.totalMs += session.durationMs
      group.items.push(session)
    }
    return Array.from(map.values())
  }, [sessions])

  const handleManualSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!onAddManualSession) return
    const parsed = Number.parseInt(manualMinutes, 10)
    if (!Number.isFinite(parsed) || parsed < 1) return
    onAddManualSession(parsed, manualNote.trim() || undefined)
    setManualNote('')
    setShowManual(false)
  }

  return (
    <section aria-label={title} className="space-y-3">
      <div className="flex items-center justify-between gap-2 px-1">
        <h2 className="text-sm font-semibold tracking-tight text-on-surface">{title}</h2>
        {onAddManualSession && (
          <button
            id={`${idPrefix}-manual-toggle`}
            type="button"
            onClick={() => setShowManual((prev) => !prev)}
            className="inline-flex h-9 items-center gap-1 rounded-full bg-surface-container px-3 text-xs font-semibold text-primary active:bg-surface-high"
          >
            <PlusIcon size={15} />
            <span>{showManual ? 'Close' : 'Log manually'}</span>
          </button>
        )}
      </div>

      {showManual && onAddManualSession && (
        <form
          onSubmit={handleManualSubmit}
          className="space-y-3 rounded-m3-lg border border-outline-variant/50 bg-surface-low p-4"
        >
          <div className="grid grid-cols-[110px_1fr] gap-2.5">
            <div>
              <label
                htmlFor={`${idPrefix}-manual-minutes`}
                className="mb-1 block text-xs font-medium text-on-surface-variant"
              >
                Minutes
              </label>
              <input
                id={`${idPrefix}-manual-minutes`}
                type="number"
                inputMode="numeric"
                min={1}
                max={720}
                required
                value={manualMinutes}
                onChange={(e) => setManualMinutes(e.target.value)}
                className="h-11 w-full rounded-m3-sm border border-outline-variant bg-surface-lowest px-3 text-sm font-medium text-on-surface tabular-nums focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor={`${idPrefix}-manual-note`}
                className="mb-1 block text-xs font-medium text-on-surface-variant"
              >
                Note (optional)
              </label>
              <input
                id={`${idPrefix}-manual-note`}
                type="text"
                maxLength={80}
                placeholder={notePlaceholder}
                value={manualNote}
                onChange={(e) => setManualNote(e.target.value)}
                className="h-11 w-full rounded-m3-sm border border-outline-variant bg-surface-lowest px-3 text-sm text-on-surface placeholder:text-on-surface-variant/65 focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          {quickNotes && quickNotes.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {quickNotes.map((tag) => {
                const active = hasManualTag(manualNote, tag)
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setManualNote((prev) => toggleManualTag(prev, tag))}
                    className={`h-7 rounded-full px-2.5 text-[11px] font-semibold ${
                      active
                        ? 'bg-primary-container text-on-primary-container'
                        : 'border border-outline-variant/70 bg-surface-lowest text-on-surface-variant active:bg-surface-high'
                    }`}
                  >
                    {tag}
                  </button>
                )
              })}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowManual(false)}
              className="h-10 rounded-full px-4 text-xs font-semibold text-on-surface-variant active:bg-surface-high"
            >
              Cancel
            </button>
            <button
              id={`${idPrefix}-manual-submit`}
              type="submit"
              className="h-10 rounded-full bg-primary px-5 text-xs font-semibold text-on-primary active:opacity-90"
            >
              Add Session
            </button>
          </div>
        </form>
      )}

      {groups.length === 0 ? (
        <div className="rounded-m3-lg border border-dashed border-outline-variant/70 bg-surface-low/60 px-4 py-7 text-center">
          <p className="text-sm font-medium text-on-surface-variant">{emptyMessage}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {groups.map((group) => (
            <div key={group.dateKey} className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
                  {formatRelativeDateHeading(group.dateKey, todayKey)}
                </span>
                <span className="text-xs font-semibold text-primary tabular-nums">
                  {formatDurationCompact(group.totalMs)} total
                </span>
              </div>

              <ul className="space-y-2">
                {group.items.map((session) => {
                  const isConfirming = pendingDeleteId === session.id
                  return (
                    <li
                      key={session.id}
                      className="flex items-center justify-between gap-3 rounded-m3-md border border-outline-variant/40 bg-surface-low px-4 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2">
                          <span className="text-sm font-semibold text-on-surface tabular-nums">
                            {formatDurationCompact(session.durationMs)}
                          </span>
                          <span className="text-xs text-on-surface-variant tabular-nums">
                            {formatTimeOfDay(session.startedAt)} – {formatTimeOfDay(session.endedAt)}
                          </span>
                        </div>
                        {session.note && (
                          <p className="mt-0.5 truncate text-xs text-on-surface-variant">
                            {session.note}
                          </p>
                        )}
                      </div>

                      {isConfirming ? (
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(null)}
                            className="h-8 rounded-full px-2.5 text-xs font-medium text-on-surface-variant active:bg-surface-high"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteSession(session.id)
                              setPendingDeleteId(null)
                            }}
                            className="h-8 rounded-full bg-error px-3 text-xs font-semibold text-on-error active:opacity-90"
                          >
                            Delete
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPendingDeleteId(session.id)}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-on-surface-variant active:bg-surface-high"
                          aria-label="Delete session"
                        >
                          <TrashIcon size={17} />
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  )
})
