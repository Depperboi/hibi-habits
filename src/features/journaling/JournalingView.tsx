import { memo } from 'react'
import { HistoryCalendar } from '../../components/HistoryCalendar'
import { CheckIcon, FlameIcon } from '../../components/Icons'
import { useJournalingHabit } from '../../hooks/useJournalingHabit'
import type { DateKey } from '../../types/habit'

interface JournalingViewProps {
  todayKey: DateKey
}

/**
 * Daily habit check-in, streak stats, and simple history calendar only.
 * Intentionally omits any journal editor or text input.
 */
export const JournalingView = memo(function JournalingView({ todayKey }: JournalingViewProps) {
  const { checkInSet, streak, toggleToday, toggleDate } = useJournalingHabit(todayKey)

  return (
    <div className="space-y-4">
      <section
        aria-label="Daily journaling check-in"
        className="rounded-m3-xl border border-outline-variant/45 bg-surface-container p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
              Daily Habit
            </p>
            <p className="mt-0.5 text-base font-semibold text-on-surface">
              {streak.completedToday ? 'Checked in for today' : 'Did you journal today?'}
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
              streak.completedToday
                ? 'bg-primary-container text-on-primary-container'
                : 'bg-surface-high text-on-surface-variant'
            }`}
          >
            {streak.completedToday ? 'Done' : 'Pending'}
          </span>
        </div>

        <button
          id="journaling-today-toggle"
          type="button"
          onClick={toggleToday}
          aria-pressed={streak.completedToday}
          className={`mt-4 flex h-14 w-full items-center justify-center gap-2.5 rounded-full px-5 text-sm font-semibold active:opacity-90 ${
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
          <span>{streak.completedToday ? 'Journaled Today' : 'Check In for Today'}</span>
        </button>

        <div className="mt-5 grid grid-cols-3 gap-2 border-t border-outline-variant/40 pt-4 text-center">
          <div>
            <div className="flex items-center justify-center gap-1">
              <FlameIcon
                size={16}
                className={streak.current > 0 ? 'text-tertiary' : 'text-outline'}
              />
              <span
                id="journaling-current-streak"
                className="text-2xl font-semibold leading-none text-on-surface tabular-nums"
              >
                {streak.current}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
              Current
            </p>
          </div>

          <div className="border-x border-outline-variant/45">
            <span
              id="journaling-best-streak"
              className="text-2xl font-semibold leading-none text-on-surface tabular-nums"
            >
              {streak.best}
            </span>
            <p className="mt-1.5 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
              Best
            </p>
          </div>

          <div>
            <span
              id="journaling-total-days"
              className="text-2xl font-semibold leading-none text-on-surface tabular-nums"
            >
              {streak.totalDays}
            </span>
            <p className="mt-1.5 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
              Total
            </p>
          </div>
        </div>
      </section>

      <HistoryCalendar
        idPrefix="journaling"
        completedDates={checkInSet}
        todayKey={todayKey}
        onToggleDate={toggleDate}
      />
    </div>
  )
})
