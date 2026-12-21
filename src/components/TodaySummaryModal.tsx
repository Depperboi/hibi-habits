import { memo, useEffect, useMemo } from 'react'
import type { TabId } from '../types/app'
import type { DateKey } from '../types/habit'
import { formatHeaderDate } from '../utils/date'
import { formatDurationCompact } from '../utils/format'
import { computeTodaySummary } from '../utils/todaySummary'
import {
  CheckIcon,
  CloseIcon,
  DrawingIcon,
  FlameIcon,
  JapaneseIcon,
  JournalingIcon,
  ReadingIcon,
  VoiceIcon,
} from './Icons'

interface TodaySummaryModalProps {
  todayKey: DateKey
  onSelectTab: (tab: TabId) => void
  onClose: () => void
}

function renderHabitIcon(id: TabId) {
  switch (id) {
    case 'japanese':
      return <JapaneseIcon size={18} />
    case 'reading':
      return <ReadingIcon size={18} />
    case 'drawing':
      return <DrawingIcon size={18} />
    case 'journaling':
      return <JournalingIcon size={18} />
    case 'voice':
      return <VoiceIcon size={18} />
  }
}

function heatmapCellTone(count: number): string {
  if (count <= 0) return 'bg-surface-container text-on-surface-variant/75'
  if (count === 1) return 'bg-primary/25 text-on-surface'
  if (count === 2) return 'bg-primary/45 text-on-surface'
  if (count <= 4) return 'bg-primary/75 text-on-primary'
  return 'bg-primary text-on-primary'
}

export const TodaySummaryModal = memo(function TodaySummaryModal({
  todayKey,
  onSelectTab,
  onClose,
}: TodaySummaryModalProps) {
  const summary = useMemo(() => computeTodaySummary(todayKey), [todayKey])
  const completionPct = Math.round((summary.completedCount / summary.totalHabits) * 100)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Today Summary"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4"
    >
      <div className="max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-m3-xl border border-outline-variant/50 bg-surface-lowest p-5 pb-7 sm:rounded-m3-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-2 border-b border-outline-variant/40 pb-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
              Today Summary
            </p>
            <h2 className="mt-0.5 text-lg font-semibold tracking-tight text-on-surface">
              {formatHeaderDate(todayKey)}
            </h2>
          </div>
          <button
            id="today-summary-close"
            type="button"
            onClick={onClose}
            aria-label="Close Today Summary"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-container text-on-surface-variant active:bg-surface-high"
          >
            <CloseIcon size={17} />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {/* Today Progress + Weekly Stats */}
          <section className="rounded-m3-lg border border-outline-variant/45 bg-surface-low p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-on-surface">
                {summary.completedCount === summary.totalHabits
                  ? 'All 5 habits complete today!'
                  : `${summary.completedCount} of ${summary.totalHabits} habits done today`}
              </span>
              <span className="rounded-full bg-primary-container px-2.5 py-0.5 text-xs font-semibold text-on-primary-container tabular-nums">
                {completionPct}%
              </span>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-high">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-200"
                style={{ width: `${completionPct}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-0.5 text-center">
              <div className="rounded-m3-sm border border-outline-variant/35 bg-surface-lowest px-2 py-2">
                <p className="text-[10px] font-medium uppercase tracking-wider text-on-surface-variant">
                  Today
                </p>
                <p className="mt-0.5 text-sm font-semibold text-on-surface tabular-nums">
                  {summary.todayTotalMs > 0 ? formatDurationCompact(summary.todayTotalMs) : '0m'}
                </p>
              </div>
              <div className="rounded-m3-sm border border-outline-variant/35 bg-surface-lowest px-2 py-2">
                <p className="text-[10px] font-medium uppercase tracking-wider text-on-surface-variant">
                  Last 7d
                </p>
                <p className="mt-0.5 text-sm font-semibold text-on-surface tabular-nums">
                  {summary.weeklyTotalMs > 0 ? formatDurationCompact(summary.weeklyTotalMs) : '0m'}
                </p>
              </div>
              <div className="rounded-m3-sm border border-outline-variant/35 bg-surface-lowest px-2 py-2">
                <p className="text-[10px] font-medium uppercase tracking-wider text-on-surface-variant">
                  Kotobashi
                </p>
                <p className="mt-0.5 text-sm font-semibold text-primary tabular-nums">
                  {summary.kotobashiTodayCards} cards
                </p>
              </div>
            </div>
          </section>

          {/* All 5 Habits List */}
          <section className="space-y-2">
            <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
              All Habits (tap to jump)
            </p>
            <div className="space-y-2">
              {summary.habits.map((habit) => {
                const goalPct =
                  habit.goalMinutes !== null && habit.goalMinutes > 0
                    ? Math.min(
                        100,
                        Math.round((habit.todayDurationMs / (habit.goalMinutes * 60_000)) * 100),
                      )
                    : null
                return (
                  <button
                    key={habit.id}
                    id={`today-summary-habit-${habit.id}`}
                    type="button"
                    onClick={() => {
                      onSelectTab(habit.id)
                      onClose()
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-m3-md border border-outline-variant/45 bg-surface-low px-3.5 py-3 text-left active:bg-surface-container"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                          habit.completedToday
                            ? 'bg-primary text-on-primary'
                            : 'bg-surface-container text-on-surface-variant'
                        }`}
                      >
                        {habit.completedToday ? (
                          <CheckIcon size={16} />
                        ) : (
                          renderHabitIcon(habit.id)
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-on-surface">
                          {habit.label}
                        </p>
                        <p className="truncate text-xs text-on-surface-variant">
                          {habit.detailText}
                        </p>
                        {goalPct !== null && (
                          <div className="mt-1.5 h-1 w-full max-w-[160px] overflow-hidden rounded-full bg-surface-high">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{ width: `${goalPct}%` }}
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-surface-lowest px-2.5 py-1 text-xs font-semibold text-on-surface tabular-nums border border-outline-variant/35">
                      <FlameIcon
                        size={13}
                        className={habit.streak > 0 ? 'text-tertiary' : 'text-outline'}
                      />
                      <span>{habit.streak}d</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </section>

          {/* 30-Day Activity Heatmap */}
          <section className="rounded-m3-lg border border-outline-variant/45 bg-surface-low p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                30-Day Activity Heatmap
              </p>
              <div className="flex items-center gap-1 text-[10px] text-on-surface-variant">
                <span>0</span>
                <span className="h-2.5 w-2.5 rounded-[3px] bg-surface-container" />
                <span className="h-2.5 w-2.5 rounded-[3px] bg-primary/25" />
                <span className="h-2.5 w-2.5 rounded-[3px] bg-primary/55" />
                <span className="h-2.5 w-2.5 rounded-[3px] bg-primary" />
                <span>5</span>
              </div>
            </div>

            <div className="grid grid-cols-10 gap-1.5">
              {summary.heatmap.map((cell) => (
                <div
                  key={cell.dateKey}
                  title={`${cell.dateKey}: ${cell.count}/5 habits`}
                  aria-label={`${cell.dateKey}: ${cell.count} of 5 habits completed`}
                  className={`flex aspect-square items-center justify-center rounded-md text-[10px] font-semibold tabular-nums ${heatmapCellTone(cell.count)} ${
                    cell.isToday ? 'ring-2 ring-tertiary ring-offset-1 ring-offset-surface-low' : ''
                  }`}
                >
                  {cell.dayOfMonth}
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
})
