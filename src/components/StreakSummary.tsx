import { memo, useMemo, useState } from 'react'
import type { DateKey, StreakStats } from '../types/habit'
import { getDayOfMonth, getRecentDateKeys, getWeekdayShortLetter } from '../utils/date'
import { formatDurationCompact } from '../utils/format'
import { CheckIcon, FlameIcon } from './Icons'

const GOAL_PRESETS = [10, 15, 20, 30, 45, 60] as const

export interface DailyGoalConfig {
  idPrefix: string
  todayTotalMs: number
  goalMinutes: number | null
  onChangeGoal: (minutes: number | null) => void
}

interface StreakSummaryProps {
  streak: StreakStats
  activeDateKeys: Set<DateKey>
  todayKey: DateKey
  secondaryLabel: string
  secondaryValue: string
  dailyGoal?: DailyGoalConfig
}

export const StreakSummary = memo(function StreakSummary({
  streak,
  activeDateKeys,
  todayKey,
  secondaryLabel,
  secondaryValue,
  dailyGoal,
}: StreakSummaryProps) {
  const [editingGoal, setEditingGoal] = useState(false)
  const recentDays = useMemo(() => getRecentDateKeys(7, todayKey), [todayKey])

  const goalMs = dailyGoal?.goalMinutes ? dailyGoal.goalMinutes * 60_000 : 0
  const goalPct =
    dailyGoal && goalMs > 0
      ? Math.min(100, Math.round((dailyGoal.todayTotalMs / goalMs) * 100))
      : 0
  const goalReached = Boolean(dailyGoal && goalMs > 0 && dailyGoal.todayTotalMs >= goalMs)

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

      {/* Optional Daily Time Target Bar */}
      {dailyGoal && (
        <div className="mt-3.5 border-t border-outline-variant/35 pt-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            {dailyGoal.goalMinutes ? (
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-medium text-on-surface-variant">Daily target</span>
                <span className="font-semibold text-on-surface tabular-nums">
                  {dailyGoal.todayTotalMs > 0
                    ? formatDurationCompact(dailyGoal.todayTotalMs)
                    : '0m'}{' '}
                  / {dailyGoal.goalMinutes}m
                </span>
                {goalReached && (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-primary-container px-2 py-0.5 text-[10px] font-semibold text-on-primary-container">
                    <CheckIcon size={11} />
                    <span>Done</span>
                  </span>
                )}
              </div>
            ) : (
              <span className="text-on-surface-variant">No daily time target</span>
            )}

            <button
              id={`${dailyGoal.idPrefix}-goal-toggle`}
              type="button"
              onClick={() => setEditingGoal((prev) => !prev)}
              className="shrink-0 rounded-full bg-surface-container px-2.5 py-1 text-[11px] font-semibold text-primary active:bg-surface-high"
            >
              {editingGoal ? 'Done' : dailyGoal.goalMinutes ? 'Edit' : 'Set target'}
            </button>
          </div>

          {dailyGoal.goalMinutes && (
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-high">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-200"
                style={{ width: `${goalPct}%` }}
              />
            </div>
          )}

          {editingGoal && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <button
                id={`${dailyGoal.idPrefix}-goal-off`}
                type="button"
                onClick={() => {
                  dailyGoal.onChangeGoal(null)
                  setEditingGoal(false)
                }}
                className={`h-8 rounded-full px-2.5 text-[11px] font-semibold ${
                  dailyGoal.goalMinutes === null
                    ? 'bg-primary text-on-primary'
                    : 'border border-outline-variant/70 bg-surface-lowest text-on-surface-variant'
                }`}
              >
                Off
              </button>
              {GOAL_PRESETS.map((mins) => {
                const active = dailyGoal.goalMinutes === mins
                return (
                  <button
                    key={mins}
                    id={`${dailyGoal.idPrefix}-goal-${mins}`}
                    type="button"
                    onClick={() => {
                      dailyGoal.onChangeGoal(mins)
                      setEditingGoal(false)
                    }}
                    className={`h-8 rounded-full px-2.5 text-[11px] font-semibold tabular-nums ${
                      active
                        ? 'bg-primary text-on-primary'
                        : 'border border-outline-variant/70 bg-surface-lowest text-on-surface'
                    }`}
                  >
                    {mins}m
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}

      <div className="mt-3.5 flex items-center justify-between gap-1 border-t border-outline-variant/40 pt-3">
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
