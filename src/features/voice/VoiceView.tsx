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
import { PitchMonitorCard } from './PitchMonitorCard'
import { PracticePassagesCard } from './PracticePassagesCard'

const VOICE_PRESETS = [5, 10, 15, 25] as const
const VOICE_QUICK_NOTES = [
  'Warmup',
  'Resonance',
  'Pitch',
  'Weight',
  'Reading Aloud',
  'Intonation',
] as const

interface VoiceViewProps {
  todayKey: DateKey
}

export const VoiceView = memo(function VoiceView({ todayKey }: VoiceViewProps) {
  const { goalMinutes, setGoalMinutes } = useDailyGoal('voice')
  const {
    sessions,
    activeDateKeys,
    streak,
    todayTotalMs,
    addSession,
    addManualSession,
    deleteSession,
  } = useSessionHabit(STORAGE_KEYS.voiceSessions, todayKey)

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
          idPrefix: 'voice',
          todayTotalMs,
          goalMinutes,
          onChangeGoal: setGoalMinutes,
        }}
      />

      <TimerCard
        habitId="voice"
        defaultMinutes={15}
        presets={VOICE_PRESETS}
        notePlaceholder="Exercise, pitch, resonance (optional)"
        quickNotes={VOICE_QUICK_NOTES}
        saveLabel="Save Log"
        onSaveSession={handleSaveTimerSession}
      />

      <PitchMonitorCard />

      <PracticePassagesCard />

      <SessionLog
        idPrefix="voice"
        sessions={sessions}
        todayKey={todayKey}
        emptyMessage="No voice training sessions logged yet. Start a session timer or add one manually."
        notePlaceholder="Warmups, pitch, resonance..."
        quickNotes={VOICE_QUICK_NOTES}
        onDeleteSession={deleteSession}
        onAddManualSession={addManualSession}
      />
    </div>
  )
})
