import { memo, useCallback, useMemo, useState } from 'react'
import { HistoryCalendar } from '../../components/HistoryCalendar'
import {
  CheckIcon,
  ChevronDownIcon,
  DrawingIcon,
  FlameIcon,
  TimerIcon,
} from '../../components/Icons'
import { SessionLog } from '../../components/SessionLog'
import { TimerCard } from '../../components/TimerCard'
import type { CapturedTimerSession } from '../../hooks/useAccurateTimer'
import { useDrawingHabit } from '../../hooks/useDrawingHabit'
import type { DateKey } from '../../types/habit'
import type { TimerStatus } from '../../types/timer'
import { getDayOfMonth, getRecentDateKeys, getWeekdayShortLetter } from '../../utils/date'
import { formatDurationCompact } from '../../utils/format'

const DRAWING_PRESETS = [10, 20, 30, 45] as const

interface DrawingViewProps {
  todayKey: DateKey
  drawingTimerStatus: TimerStatus
}

export const DrawingView = memo(function DrawingView({
  todayKey,
  drawingTimerStatus,
}: DrawingViewProps) {
  const {
    checkInSet,
    sessions,
    streak,
    todayTotalMs,
    toggleToday,
    toggleDate,
    addTimedSession,
    deleteSession,
  } = useDrawingHabit(todayKey)

  const [timerExpanded, setTimerExpanded] = useState(
    () => drawingTimerStatus !== 'idle',
  )

  const isTimerOpen = timerExpanded || drawingTimerStatus !== 'idle'
  const recentDays = useMemo(() => getRecentDateKeys(7, todayKey), [todayKey])

  const handleSaveTimerSession = useCallback(
    (session: CapturedTimerSession, note?: string) => {
      addTimedSession({
        startedAt: session.startedAt,
        endedAt: session.endedAt,
        durationMs: session.durationMs,
        note,
      })
    },
    [addTimedSession],
  )

  return (
    <div className="space-y-4">
      {/* Primary focus: Daily Drawing Streak & Check-In */}
      <section
        aria-label="Daily drawing check-in"
        className="rounded-m3-xl border border-outline-variant/45 bg-surface-container p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-on-surface-variant">
              <DrawingIcon size={17} />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Drawing Streak
              </span>
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <FlameIcon
                size={26}
                className={streak.current > 0 ? 'text-tertiary' : 'text-outline'}
              />
              <span
                id="drawing-current-streak"
                className="text-4xl font-semibold leading-none tracking-tight text-on-surface tabular-nums"
              >
                {streak.current}
              </span>
              <span className="text-sm font-medium text-on-surface-variant">
                {streak.current === 1 ? 'day' : 'days'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 text-right">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                Best
              </p>
              <p className="mt-0.5 text-base font-semibold text-on-surface tabular-nums">
                {streak.best}d
              </p>
            </div>
            <div className="h-8 w-px bg-outline-variant/60" aria-hidden="true" />
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                Total
              </p>
              <p className="mt-0.5 text-base font-semibold text-on-surface tabular-nums">
                {streak.totalDays}d
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <p className="text-base font-semibold text-on-surface">
            {streak.completedToday ? 'Checked in for today' : 'Have you drawn today?'}
          </p>
          <span
            className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs font-semibold ${
              streak.completedToday
                ? 'bg-primary-container text-on-primary-container'
                : 'bg-surface-high text-on-surface-variant'
            }`}
          >
            {streak.completedToday ? 'Done' : 'Pending'}
          </span>
        </div>

        <button
          id="drawing-today-checkin"
          type="button"
          onClick={toggleToday}
          aria-pressed={streak.completedToday}
          className={`mt-3.5 flex h-14 w-full items-center justify-center gap-2.5 rounded-full px-5 text-sm font-semibold active:opacity-90 ${
            streak.completedToday
              ? 'bg-primary-container text-on-primary-container'
              : 'bg-primary text-on-primary'
          }`}
        >
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-full ${
              streak.completedToday
                ? 'bg-primary text-on-primary'
                : 'border-2 border-on-primary/70'
            }`}
          >
            {streak.completedToday && <CheckIcon size={15} />}
          </span>
          <span>{streak.completedToday ? 'Drew Today' : 'Yes, I Drew Today'}</span>
        </button>

        <div className="mt-4 flex items-center justify-between gap-1 border-t border-outline-variant/40 pt-3.5">
          {recentDays.map((dateKey) => {
            const done = checkInSet.has(dateKey)
            const isToday = dateKey === todayKey
            return (
              <div key={dateKey} className="flex flex-1 flex-col items-center gap-1">
                <span
                  className={`text-[11px] font-medium ${
                    isToday ? 'text-primary' : 'text-on-surface-variant'
                  }`}
                >
                  {getWeekdayShortLetter(dateKey)}
                </span>
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${
                    done
                      ? 'bg-primary text-on-primary'
                      : isToday
                        ? 'border-2 border-primary/70 bg-surface-lowest text-primary'
                        : 'bg-surface-high/80 text-on-surface-variant'
                  }`}
                >
                  {done ? <CheckIcon size={15} /> : getDayOfMonth(dateKey)}
                </span>
              </div>
            )
          })}
        </div>
      </section>

      {/* Optional Session Timer (Collapsible when idle) */}
      <div className="space-y-3">
        <button
          id="drawing-optional-timer-toggle"
          type="button"
          onClick={() => setTimerExpanded((prev) => !prev)}
          aria-expanded={isTimerOpen}
          className="flex w-full items-center justify-between rounded-m3-lg border border-outline-variant/45 bg-surface-low px-4 py-3.5 text-left active:bg-surface-high"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-container text-primary">
              <TimerIcon size={19} />
            </span>
            <div>
              <p className="text-sm font-semibold text-on-surface">
                Session Timer{' '}
                <span className="font-normal text-on-surface-variant">(Optional)</span>
              </p>
              <p className="text-xs text-on-surface-variant">
                {drawingTimerStatus === 'running'
                  ? 'Timer running in progress'
                  : drawingTimerStatus === 'completed'
                    ? 'Timer completed — tap to save'
                    : todayTotalMs > 0
                      ? `${formatDurationCompact(todayTotalMs)} timed today`
                      : 'Time a drawing session and auto-check in'}
              </p>
            </div>
          </div>
          <ChevronDownIcon
            size={20}
            className={`shrink-0 text-on-surface-variant ${isTimerOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {isTimerOpen && (
          <TimerCard
            habitId="drawing"
            defaultMinutes={20}
            presets={DRAWING_PRESETS}
            notePlaceholder="Note (e.g. gesture, portrait, sketch)"
            saveLabel="Save & Check"
            onSaveSession={handleSaveTimerSession}
          />
        )}
      </div>

      {/* History Calendar */}
      <HistoryCalendar
        idPrefix="drawing"
        completedDates={checkInSet}
        todayKey={todayKey}
        onToggleDate={toggleDate}
      />

      {/* Show timed drawing sessions only when the user has logged any */}
      {sessions.length > 0 && (
        <SessionLog
          idPrefix="drawing"
          title="Timed Drawing Sessions"
          sessions={sessions}
          todayKey={todayKey}
          emptyMessage=""
          onDeleteSession={deleteSession}
        />
      )}
    </div>
  )
})
