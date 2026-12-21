import { memo, useCallback, useMemo, useState } from 'react'
import { CardsIcon, ChevronRightIcon, TimerIcon } from '../../components/Icons'
import { SessionLog } from '../../components/SessionLog'
import { StreakSummary } from '../../components/StreakSummary'
import { TimerCard } from '../../components/TimerCard'
import type { CapturedTimerSession } from '../../hooks/useAccurateTimer'
import { useDailyGoal } from '../../hooks/useDailyGoals'
import { useSessionHabit } from '../../hooks/useSessionHabit'
import type { DateKey } from '../../types/habit'
import { formatDurationCompact } from '../../utils/format'
import { STORAGE_KEYS, readStorageString, writeStorageString } from '../../utils/storage'
import { KotobashiStudio } from './kotobashi/KotobashiStudio'
import { readKotobashiSummary } from './kotobashi/useKotobashiState'

const JAPANESE_PRESETS = [15, 25, 45, 60] as const

type JapaneseSubTab = 'study' | 'kotobashi'

function loadInitialSubTab(): JapaneseSubTab {
  const saved = readStorageString(STORAGE_KEYS.japaneseSubTab)
  return saved === 'kotobashi' ? 'kotobashi' : 'study'
}

interface JapaneseViewProps {
  todayKey: DateKey
}

export const JapaneseView = memo(function JapaneseView({ todayKey }: JapaneseViewProps) {
  const [subTab, setSubTab] = useState<JapaneseSubTab>(loadInitialSubTab)
  const { goalMinutes, setGoalMinutes } = useDailyGoal('japanese')

  const {
    sessions,
    activeDateKeys,
    streak,
    todayTotalMs,
    addSession,
    addManualSession,
    deleteSession,
  } = useSessionHabit(STORAGE_KEYS.japaneseSessions, todayKey)

  const handleSelectSubTab = useCallback((next: JapaneseSubTab) => {
    setSubTab(next)
    writeStorageString(STORAGE_KEYS.japaneseSubTab, next)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [])

  const handleSaveTimerSession = useCallback(
    (session: CapturedTimerSession, note?: string) => {
      addSession({
        startedAt: session.startedAt,
        endedAt: session.endedAt,
        durationMs: session.durationMs,
        note,
      })
    },
    [addSession],
  )

  // Refresh lightweight localStorage summary whenever returning to Study & Timer or on date rollover.
  const kotobashiSummary = useMemo(() => {
    void subTab
    return readKotobashiSummary(todayKey)
  }, [todayKey, subTab])

  return (
    <div className="space-y-4">
      {/* Persisted Japanese Section Sub-Tab Switcher */}
      <div
        role="tablist"
        aria-label="Japanese Study mode"
        className="grid grid-cols-2 gap-1 rounded-full border border-outline-variant/45 bg-surface-container p-1"
      >
        <button
          id="japanese-subtab-study"
          type="button"
          role="tab"
          aria-selected={subTab === 'study'}
          onClick={() => handleSelectSubTab('study')}
          className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${
            subTab === 'study'
              ? 'bg-primary text-on-primary'
              : 'text-on-surface-variant active:bg-surface-high'
          }`}
        >
          <TimerIcon size={15} />
          <span>Study &amp; Timer</span>
        </button>

        <button
          id="japanese-subtab-kotobashi"
          type="button"
          role="tab"
          aria-selected={subTab === 'kotobashi'}
          onClick={() => handleSelectSubTab('kotobashi')}
          className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${
            subTab === 'kotobashi'
              ? 'bg-primary text-on-primary'
              : 'text-on-surface-variant active:bg-surface-high'
          }`}
        >
          <CardsIcon size={15} />
          <span>Kotobashi 3000</span>
          {kotobashiSummary.dueCount > 0 && (
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums ${
                subTab === 'kotobashi'
                  ? 'bg-on-primary/20 text-on-primary'
                  : 'bg-tertiary-container text-on-tertiary-container'
              }`}
            >
              {kotobashiSummary.dueCount > 99 ? '99+' : kotobashiSummary.dueCount}
            </span>
          )}
        </button>
      </div>

      {subTab === 'study' ? (
        <>
          <StreakSummary
            streak={streak}
            activeDateKeys={activeDateKeys}
            todayKey={todayKey}
            secondaryLabel="Today"
            secondaryValue={todayTotalMs > 0 ? formatDurationCompact(todayTotalMs) : '0m'}
            dailyGoal={{
              idPrefix: 'japanese',
              todayTotalMs,
              goalMinutes,
              onChangeGoal: setGoalMinutes,
            }}
          />

          {/* Compact Kotobashi 3000 Quick-Resume Card */}
          <button
            id="japanese-open-kotobashi"
            type="button"
            onClick={() => handleSelectSubTab('kotobashi')}
            className="flex w-full items-center justify-between gap-2.5 rounded-m3-lg border border-outline-variant/45 bg-surface-low p-3.5 text-left transition-colors active:bg-surface-container"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="jp-font flex h-10 w-10 shrink-0 items-center justify-center rounded-m3-md bg-primary-container text-lg font-bold text-on-primary-container">
                橋
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-semibold text-on-surface">
                    Kotobashi 3000
                  </span>
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-secondary-container px-2 py-0.5 text-[10px] font-semibold text-on-secondary-container">
                    SRS
                  </span>
                </div>
                <p className="mt-0.5 truncate text-xs text-on-surface-variant tabular-nums">
                  {kotobashiSummary.masteredCount}/3k usta · Bugün {kotobashiSummary.todayCount}
                  {kotobashiSummary.dueCount > 0
                    ? ` · ${kotobashiSummary.dueCount} tekrar`
                    : kotobashiSummary.currentCardId
                      ? ` · #${kotobashiSummary.currentCardId}`
                      : ' · 30 deste'}
                </p>
              </div>
            </div>
            <span className="inline-flex h-8 shrink-0 items-center gap-0.5 rounded-full bg-secondary-container px-2.5 text-xs font-semibold text-on-secondary-container">
              <span>{kotobashiSummary.currentCardId ? 'Devam' : 'Aç'}</span>
              <ChevronRightIcon size={14} />
            </span>
          </button>

          <TimerCard
            habitId="japanese"
            defaultMinutes={25}
            presets={JAPANESE_PRESETS}
            notePlaceholder="Note (e.g. Kotobashi, immersion)"
            saveLabel="Save Log"
            onSaveSession={handleSaveTimerSession}
          />

          <SessionLog
            idPrefix="japanese"
            sessions={sessions}
            todayKey={todayKey}
            emptyMessage="No Japanese study sessions yet. Start the timer or log a session manually."
            notePlaceholder="Kotobashi, listening, grammar..."
            onDeleteSession={deleteSession}
            onAddManualSession={addManualSession}
          />
        </>
      ) : (
        <KotobashiStudio
          todayKey={todayKey}
          onSaveTimerSession={handleSaveTimerSession}
          onLogFlashcardSession={addManualSession}
        />
      )}
    </div>
  )
})
