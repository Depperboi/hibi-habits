import { memo, useCallback } from 'react'
import { SessionLog } from '../../components/SessionLog'
import { StreakSummary } from '../../components/StreakSummary'
import { TimerCard } from '../../components/TimerCard'
import type { CapturedTimerSession } from '../../hooks/useAccurateTimer'
import { useSessionHabit } from '../../hooks/useSessionHabit'
import type { DateKey } from '../../types/habit'
import { formatDurationCompact } from '../../utils/format'
import { STORAGE_KEYS } from '../../utils/storage'

const JAPANESE_PRESETS = [15, 25, 45, 60] as const

interface JapaneseViewProps {
  todayKey: DateKey
}

export const JapaneseView = memo(function JapaneseView({ todayKey }: JapaneseViewProps) {
  const {
    sessions,
    activeDateKeys,
    streak,
    todayTotalMs,
    addSession,
    addManualSession,
    deleteSession,
  } = useSessionHabit(STORAGE_KEYS.japaneseSessions, todayKey)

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

  return (
    <div className="space-y-4">
      <StreakSummary
        streak={streak}
        activeDateKeys={activeDateKeys}
        todayKey={todayKey}
        secondaryLabel="Today"
        secondaryValue={todayTotalMs > 0 ? formatDurationCompact(todayTotalMs) : '0m'}
      />

      <TimerCard
        habitId="japanese"
        defaultMinutes={25}
        presets={JAPANESE_PRESETS}
        notePlaceholder="Note (e.g. Anki, immersion)"
        saveLabel="Save Log"
        onSaveSession={handleSaveTimerSession}
      />

      <SessionLog
        idPrefix="japanese"
        sessions={sessions}
        todayKey={todayKey}
        emptyMessage="No Japanese study sessions yet. Start the timer or log a session manually."
        notePlaceholder="Anki, listening, grammar..."
        onDeleteSession={deleteSession}
        onAddManualSession={addManualSession}
      />
    </div>
  )
})
