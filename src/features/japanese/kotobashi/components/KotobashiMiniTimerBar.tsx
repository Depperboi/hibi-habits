import { memo } from 'react'
import { CheckIcon, PauseIcon, PlayIcon, TimerIcon } from '../../../../components/Icons'
import { useAccurateTimer, type CapturedTimerSession } from '../../../../hooks/useAccurateTimer'
import { formatClockMs } from '../../../../utils/format'

interface KotobashiMiniTimerBarProps {
  sittingCount: number
  onSaveTimerSession: (session: CapturedTimerSession, note?: string) => void
  onToast: (message: string) => void
}

export const KotobashiMiniTimerBar = memo(function KotobashiMiniTimerBar({
  sittingCount,
  onSaveTimerSession,
  onToast,
}: KotobashiMiniTimerBarProps) {
  const timer = useAccurateTimer('japanese', 25)
  const displayClock = formatClockMs(
    timer.displayMs,
    timer.mode === 'countdown' ? 'remaining' : 'elapsed',
  )
  const canSave = timer.elapsedMs >= 1000

  const handleSave = () => {
    const captured = timer.finishAndCapture()
    if (!captured) return
    const note =
      sittingCount > 0
        ? `Kotobashi 3000 (${sittingCount} kart)`
        : 'Kotobashi 3000 flashcards'
    onSaveTimerSession(captured, note)
    onToast('Çalışma süresi Japanese Study günlüğüne kaydedildi')
  }

  return (
    <div
      aria-label="Japanese study timer quick bar"
      className="flex items-center justify-between gap-2 rounded-m3-lg border border-outline-variant/45 bg-surface-low px-3.5 py-2.5"
    >
      <div className="flex min-w-0 items-center gap-2">
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
            timer.status === 'running'
              ? 'bg-tertiary-container text-on-tertiary-container'
              : timer.status === 'completed'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container text-on-surface-variant'
          }`}
        >
          <TimerIcon size={16} />
        </span>
        <div className="min-w-0">
          <div className="flex items-baseline gap-1.5">
            <span className="text-sm font-semibold text-on-surface tabular-nums">
              {displayClock}
            </span>
            <span className="truncate text-[11px] font-medium text-on-surface-variant">
              {timer.status === 'idle'
                ? 'Study timer'
                : timer.status === 'running'
                  ? 'Running • sleep-safe'
                  : timer.status === 'paused'
                    ? 'Paused'
                    : 'Target reached'}
            </span>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        {timer.status === 'idle' && (
          <button
            id="kotobashi-timer-start"
            type="button"
            onClick={timer.start}
            className="inline-flex h-9 items-center gap-1 rounded-full bg-secondary-container px-3 text-xs font-semibold text-on-secondary-container active:opacity-85"
          >
            <PlayIcon size={13} />
            <span>Start</span>
          </button>
        )}

        {timer.status === 'running' && (
          <>
            <button
              id="kotobashi-timer-pause"
              type="button"
              onClick={timer.pause}
              className="inline-flex h-9 items-center gap-1 rounded-full bg-surface-container px-3 text-xs font-semibold text-on-surface active:opacity-85"
              aria-label="Pause Japanese timer"
            >
              <PauseIcon size={13} />
              <span>Pause</span>
            </button>
            <button
              id="kotobashi-timer-save"
              type="button"
              disabled={!canSave}
              onClick={handleSave}
              className="inline-flex h-9 items-center gap-1 rounded-full bg-primary px-3 text-xs font-semibold text-on-primary active:opacity-85 disabled:opacity-40"
            >
              <CheckIcon size={14} />
              <span>Log</span>
            </button>
          </>
        )}

        {timer.status === 'paused' && (
          <>
            <button
              id="kotobashi-timer-resume"
              type="button"
              onClick={timer.resume}
              className="inline-flex h-9 items-center gap-1 rounded-full bg-primary px-3 text-xs font-semibold text-on-primary active:opacity-85"
            >
              <PlayIcon size={13} />
              <span>Resume</span>
            </button>
            <button
              id="kotobashi-timer-save-paused"
              type="button"
              disabled={!canSave}
              onClick={handleSave}
              className="inline-flex h-9 items-center gap-1 rounded-full bg-primary-container px-3 text-xs font-semibold text-on-primary-container active:opacity-85 disabled:opacity-40"
            >
              <CheckIcon size={14} />
              <span>Log</span>
            </button>
          </>
        )}

        {timer.status === 'completed' && (
          <button
            id="kotobashi-timer-save-complete"
            type="button"
            onClick={handleSave}
            className="inline-flex h-9 items-center gap-1 rounded-full bg-primary px-3.5 text-xs font-semibold text-on-primary active:opacity-85"
          >
            <CheckIcon size={14} />
            <span>Save Session</span>
          </button>
        )}
      </div>
    </div>
  )
})
