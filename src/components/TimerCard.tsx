import { memo, useState } from 'react'
import { useAccurateTimer, type CapturedTimerSession } from '../hooks/useAccurateTimer'
import type { TimedHabitId } from '../types/app'
import { formatClockMs, formatDurationCompact } from '../utils/format'
import {
  getNotificationPermissionState,
  isNotificationApiSupported,
  playTimerChime,
  primeTimerAudio,
  requestTimerNotificationPermission,
  setTimerChimeEnabled,
  setTimerNotifyEnabled,
  useTimerAlertPrefs,
} from '../utils/timerAlerts'
import { BellIcon, BellOffIcon, CheckIcon, PauseIcon, PlayIcon, ResetIcon } from './Icons'

interface TimerCardProps {
  habitId: TimedHabitId
  defaultMinutes: number
  presets: readonly number[]
  notePlaceholder?: string
  quickNotes?: readonly string[]
  saveLabel?: string
  onSaveSession: (session: CapturedTimerSession, note?: string) => void
}

function toggleQuickNoteTag(current: string, tag: string): string {
  const parts = current
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)
  const lowerTag = tag.toLowerCase()
  const exists = parts.some((p) => p.toLowerCase() === lowerTag)
  const next = exists
    ? parts.filter((p) => p.toLowerCase() !== lowerTag)
    : [...parts, tag]
  const joined = next.join(', ')
  return joined.length <= 80 ? joined : current
}

function hasQuickNoteTag(current: string, tag: string): boolean {
  const lowerTag = tag.toLowerCase()
  return current
    .split(',')
    .map((p) => p.trim().toLowerCase())
    .includes(lowerTag)
}

export const TimerCard = memo(function TimerCard({
  habitId,
  defaultMinutes,
  presets,
  notePlaceholder,
  quickNotes,
  saveLabel = 'Finish & Save',
  onSaveSession,
}: TimerCardProps) {
  const timer = useAccurateTimer(habitId, defaultMinutes)
  const alertPrefs = useTimerAlertPrefs()
  const [note, setNote] = useState('')
  const [notifyDeniedNote, setNotifyDeniedNote] = useState(false)

  const selectedMinutes = Math.round(timer.durationMs / 60_000)
  const canSave = timer.elapsedMs >= 1000
  const displayClock = formatClockMs(
    timer.displayMs,
    timer.mode === 'countdown' ? 'remaining' : 'elapsed',
  )

  const notificationsSupported = isNotificationApiSupported()
  const notifyActive =
    alertPrefs.notifyEnabled && getNotificationPermissionState() === 'granted'

  const handleToggleChime = () => {
    const next = !alertPrefs.chimeEnabled
    setTimerChimeEnabled(next)
    if (next) {
      primeTimerAudio()
      playTimerChime()
    }
  }

  const handleTestChime = () => {
    primeTimerAudio()
    playTimerChime()
  }

  const handleToggleNotify = async () => {
    setNotifyDeniedNote(false)
    if (notifyActive) {
      setTimerNotifyEnabled(false)
      return
    }
    const perm = await requestTimerNotificationPermission()
    if (perm === 'granted') {
      setTimerNotifyEnabled(true)
    } else {
      setTimerNotifyEnabled(false)
      if (perm === 'denied') {
        setNotifyDeniedNote(true)
      }
    }
  }

  const handleSave = () => {
    const captured = timer.finishAndCapture()
    if (!captured) return
    onSaveSession(captured, note.trim() || undefined)
    setNote('')
  }

  const handleDiscard = () => {
    timer.reset()
    setNote('')
  }

  let statusCaption =
    timer.mode === 'stopwatch'
      ? 'Stopwatch ready'
      : `Countdown • ${selectedMinutes} min target`
  if (timer.status === 'running') {
    statusCaption = 'Running • accurate while locked'
  } else if (timer.status === 'paused') {
    statusCaption = `Paused • ${formatDurationCompact(timer.elapsedMs)} elapsed`
  } else if (timer.status === 'completed') {
    statusCaption = 'Target reached • ready to save'
  }

  return (
    <section
      aria-label="Session timer"
      className="rounded-m3-xl border border-outline-variant/45 bg-surface-container p-5"
    >
      {/* Mode segmented control (editable while idle) */}
      <div className="flex items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Timer mode"
          className="inline-grid w-full grid-cols-2 rounded-full border border-outline-variant/80 bg-surface-lowest/70 p-1"
        >
          <button
            id={`timer-${habitId}-mode-stopwatch`}
            type="button"
            disabled={timer.status !== 'idle'}
            onClick={() => timer.setMode('stopwatch')}
            className={`h-9 rounded-full text-xs font-semibold ${
              timer.mode === 'stopwatch'
                ? 'bg-secondary-container text-on-secondary-container'
                : 'text-on-surface-variant'
            } disabled:opacity-70`}
          >
            Stopwatch
          </button>
          <button
            id={`timer-${habitId}-mode-countdown`}
            type="button"
            disabled={timer.status !== 'idle'}
            onClick={() => timer.setMode('countdown')}
            className={`h-9 rounded-full text-xs font-semibold ${
              timer.mode === 'countdown'
                ? 'bg-secondary-container text-on-secondary-container'
                : 'text-on-surface-variant'
            } disabled:opacity-70`}
          >
            Countdown
          </button>
        </div>
      </div>

      {/* Countdown presets & stepper when idle */}
      {timer.mode === 'countdown' && timer.status === 'idle' && (
        <div className="mt-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {presets.map((minutes) => {
              const active = selectedMinutes === minutes
              return (
                <button
                  key={minutes}
                  id={`timer-${habitId}-preset-${minutes}`}
                  type="button"
                  onClick={() => timer.setDurationMinutes(minutes)}
                  className={`h-9 min-w-[54px] rounded-full px-3 text-xs font-semibold tabular-nums ${
                    active
                      ? 'bg-primary-container text-on-primary-container'
                      : 'border border-outline-variant/80 bg-surface-lowest/60 text-on-surface-variant'
                  }`}
                >
                  {minutes}m
                </button>
              )
            })}
          </div>
          <div className="flex items-center justify-center gap-3">
            <button
              id={`timer-${habitId}-minus-5`}
              type="button"
              onClick={() => timer.setDurationMinutes(selectedMinutes - 5)}
              disabled={selectedMinutes <= 1}
              className="h-8 rounded-full border border-outline-variant/70 bg-surface-lowest/60 px-3 text-xs font-semibold text-on-surface-variant disabled:opacity-40"
              aria-label="Decrease target by 5 minutes"
            >
              -5m
            </button>
            <span className="min-w-[74px] text-center text-xs font-medium text-on-surface-variant tabular-nums">
              {selectedMinutes} min
            </span>
            <button
              id={`timer-${habitId}-plus-5`}
              type="button"
              onClick={() => timer.setDurationMinutes(selectedMinutes + 5)}
              disabled={selectedMinutes >= 240}
              className="h-8 rounded-full border border-outline-variant/70 bg-surface-lowest/60 px-3 text-xs font-semibold text-on-surface-variant disabled:opacity-40"
              aria-label="Increase target by 5 minutes"
            >
              +5m
            </button>
          </div>
        </div>
      )}

      {/* Clock Display */}
      <div className="my-5 text-center">
        <div
          id={`timer-${habitId}-display`}
          role="timer"
          aria-live="off"
          className={`text-[52px] font-medium leading-none tracking-tight tabular-nums ${
            timer.status === 'completed' ? 'text-primary' : 'text-on-surface'
          }`}
        >
          {displayClock}
        </div>
        <p className="mt-2 text-xs font-medium text-on-surface-variant">{statusCaption}</p>

        {timer.mode === 'countdown' && timer.status !== 'idle' && (
          <div className="mx-auto mt-3.5 h-1.5 max-w-[240px] overflow-hidden rounded-full bg-surface-high">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${Math.round(timer.progressRatio * 100)}%` }}
            />
          </div>
        )}
      </div>

      {/* Optional session note field while active/paused/completed */}
      {notePlaceholder && timer.status !== 'idle' && (
        <div className="mb-4 space-y-2">
          <input
            id={`timer-${habitId}-note`}
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={80}
            placeholder={notePlaceholder}
            className="h-11 w-full rounded-m3-md border border-outline-variant/80 bg-surface-lowest px-3.5 text-sm text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary focus:outline-none"
          />
          {quickNotes && quickNotes.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {quickNotes.map((tag) => {
                const active = hasQuickNoteTag(note, tag)
                return (
                  <button
                    key={tag}
                    id={`timer-${habitId}-tag-${tag.toLowerCase().replace(/\s+/g, '-')}`}
                    type="button"
                    onClick={() => setNote((prev) => toggleQuickNoteTag(prev, tag))}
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
        </div>
      )}

      {/* Action Buttons */}
      {timer.status === 'idle' && (
        <button
          id={`timer-${habitId}-start`}
          type="button"
          onClick={timer.start}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-on-primary active:opacity-90"
        >
          <PlayIcon size={18} />
          <span>Start Session</span>
        </button>
      )}

      {timer.status === 'running' && (
        <div className="grid grid-cols-2 gap-2.5">
          <button
            id={`timer-${habitId}-pause`}
            type="button"
            onClick={timer.pause}
            className="flex h-12 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-secondary-container px-3 text-sm font-semibold text-on-secondary-container active:opacity-90"
          >
            <PauseIcon size={17} />
            <span>Pause</span>
          </button>
          <button
            id={`timer-${habitId}-finish`}
            type="button"
            disabled={!canSave}
            onClick={handleSave}
            className="flex h-12 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-primary px-3 text-sm font-semibold text-on-primary active:opacity-90 disabled:opacity-45"
          >
            <CheckIcon size={17} />
            <span>{saveLabel}</span>
          </button>
        </div>
      )}

      {timer.status === 'paused' && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              id={`timer-${habitId}-resume`}
              type="button"
              onClick={timer.resume}
              className="flex h-12 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-primary px-3 text-sm font-semibold text-on-primary active:opacity-90"
            >
              <PlayIcon size={17} />
              <span>Resume</span>
            </button>
            <button
              id={`timer-${habitId}-save-paused`}
              type="button"
              disabled={!canSave}
              onClick={handleSave}
              className="flex h-12 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-primary-container px-3 text-sm font-semibold text-on-primary-container active:opacity-90 disabled:opacity-45"
            >
              <CheckIcon size={17} />
              <span>Save</span>
            </button>
          </div>
          <button
            id={`timer-${habitId}-reset`}
            type="button"
            onClick={handleDiscard}
            className="flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-outline-variant/80 text-xs font-semibold text-on-surface-variant active:bg-surface-high"
          >
            <ResetIcon size={15} />
            <span>Discard & Reset</span>
          </button>
        </div>
      )}

      {timer.status === 'completed' && (
        <div className="space-y-2.5">
          <button
            id={`timer-${habitId}-save-complete`}
            type="button"
            onClick={handleSave}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-on-primary active:opacity-90"
          >
            <CheckIcon size={18} />
            <span>Save {formatDurationCompact(timer.durationMs)} Session</span>
          </button>
          <button
            id={`timer-${habitId}-discard-complete`}
            type="button"
            onClick={handleDiscard}
            className="flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-outline-variant/80 text-xs font-semibold text-on-surface-variant active:bg-surface-high"
          >
            <ResetIcon size={15} />
            <span>Discard</span>
          </button>
        </div>
      )}

      {/* Subtle Countdown Finish Alert Strip (Chime + optional Background Notification) */}
      {timer.mode === 'countdown' && (
        <div className="mt-3.5 border-t border-outline-variant/35 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                id={`timer-${habitId}-chime-toggle`}
                type="button"
                aria-pressed={alertPrefs.chimeEnabled}
                onClick={handleToggleChime}
                className={`inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-semibold active:opacity-85 ${
                  alertPrefs.chimeEnabled
                    ? 'bg-primary-container text-on-primary-container'
                    : 'border border-outline-variant/75 bg-surface-lowest/70 text-on-surface-variant'
                }`}
              >
                {alertPrefs.chimeEnabled ? <BellIcon size={13} /> : <BellOffIcon size={13} />}
                <span>{alertPrefs.chimeEnabled ? 'Chime on' : 'Chime off'}</span>
              </button>

              {alertPrefs.chimeEnabled && (
                <button
                  id={`timer-${habitId}-chime-test`}
                  type="button"
                  onClick={handleTestChime}
                  className="inline-flex h-7 items-center rounded-full border border-outline-variant/75 bg-surface-lowest/70 px-2.5 text-[11px] font-semibold text-on-surface-variant active:bg-surface-high"
                >
                  Test
                </button>
              )}
            </div>

            {notificationsSupported && (
              <button
                id={`timer-${habitId}-notify-toggle`}
                type="button"
                aria-pressed={notifyActive}
                onClick={() => void handleToggleNotify()}
                className={`inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold active:opacity-85 ${
                  notifyActive
                    ? 'bg-secondary-container text-on-secondary-container'
                    : 'border border-outline-variant/75 bg-surface-lowest/70 text-on-surface-variant'
                }`}
              >
                <span>{notifyActive ? 'Notify on' : 'Notify'}</span>
              </button>
            )}
          </div>

          {notifyDeniedNote && (
            <p className="mt-2 text-[11px] text-on-surface-variant">
              Browser notifications are blocked in site settings — the gentle in-app chime still
              works while Hibi is open.
            </p>
          )}
        </div>
      )}
    </section>
  )
})
