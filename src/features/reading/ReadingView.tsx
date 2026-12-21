import { memo, useCallback } from 'react'
import { SessionLog } from '../../components/SessionLog'
import { StreakSummary } from '../../components/StreakSummary'
import { TimerCard } from '../../components/TimerCard'
import type { CapturedTimerSession } from '../../hooks/useAccurateTimer'
import { useDailyGoal } from '../../hooks/useDailyGoals'
import { useSessionHabit } from '../../hooks/useSessionHabit'
import type { DateKey } from '../../types/habit'
import { formatDurationCompact } from '../../utils/format'
import { STORAGE_KEYS } from '../../utils/storage'

const READING_PRESETS = [15, 30, 45, 60] as const

interface ReadingViewProps {
  todayKey: DateKey
}

export const ReadingView = memo(function ReadingView({ todayKey }: ReadingViewProps) {
  const { goalMinutes, setGoalMinutes } = useDailyGoal('reading')
  const {
    sessions,
    activeDateKeys,
    streak,
    todayTotalMs,
    addSession,
    addManualSession,
    deleteSession,
  } = useSessionHabit(STORAGE_KEYS.readingSessions, todayKey)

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
        dailyGoal={{
          idPrefix: 'reading',
          todayTotalMs,
          goalMinutes,
          onChangeGoal: setGoalMinutes,
        }}
      />

      <TimerCard
        habitId="reading"
        defaultMinutes={30}
        presets={READING_PRESETS}
        notePlaceholder="Book or chapter (optional)"
        saveLabel="Save Log"
        onSaveSession={handleSaveTimerSession}
      />

      <SessionLog
        idPrefix="reading"
        sessions={sessions}
        todayKey={todayKey}
        emptyMessage="No reading sessions logged yet. Start a reading timer or add one manually."
        notePlaceholder="Book title, pages..."
        onDeleteSession={deleteSession}
        onAddManualSession={addManualSession}
      />
    </div>
  )
})
