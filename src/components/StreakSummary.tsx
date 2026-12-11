import { memo, useMemo } from 'react'
import type { DateKey, StreakStats } from '../types/habit'
import { getDayOfMonth, getRecentDateKeys, getWeekdayShortLetter } from '../utils/date'
import { CheckIcon, FlameIcon } from './Icons'

interface StreakSummaryProps {
  streak: StreakStats
  activeDateKeys: Set<DateKey>
  todayKey: DateKey
  secondaryLabel: string
  secondaryValue: string
}

export const StreakSummary = memo(function StreakSummary({
  streak,
  activeDateKeys,
  todayKey,
  secondaryLabel,
  secondaryValue,
}: StreakSummaryProps) {
  const recentDays = useMemo(() => getRecentDateKeys(7, todayKey), [todayKey])

  return (
    <section
      aria-label="Streak overview"
      className="rounded-m3-xl border border-outline-variant/45 bg-surface-low p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5">
            <FlameIcon
              size={20}
              className={streak.current > 0 ? 'text-tertiary' : 'text-outline'}
            />
            <span className="text-xs font-medium uppercase tracking-wider text-on-surface-variant">
              Current Streak
            </span>
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-3xl font-semibold leading-none tracking-tight text-on-surface tabular-nums">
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
              {secondaryLabel}
            </p>
            <p className="mt-0.5 text-base font-semibold text-on-surface tabular-nums">
              {secondaryValue}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-1 border-t border-outline-variant/40 pt-3">
        {recentDays.map((dateKey) => {
          const done = activeDateKeys.has(dateKey)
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
                      : 'bg-surface-container text-on-surface-variant'
                }`}
                aria-label={`${dateKey}: ${done ? 'completed' : 'not completed'}`}
              >
                {done ? <CheckIcon size={15} /> : getDayOfMonth(dateKey)}
              </span>
            </div>
          )
        })}
      </div>
    </section>
  )
})
