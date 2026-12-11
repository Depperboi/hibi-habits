import { memo, useMemo, useState } from 'react'
import type { DateKey } from '../types/habit'
import { formatMonthYear, getMonthCalendarCells, parseLocalDateKey } from '../utils/date'
import { ChevronLeftIcon, ChevronRightIcon } from './Icons'

const WEEKDAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const

interface HistoryCalendarProps {
  idPrefix: string
  completedDates: Set<DateKey>
  todayKey: DateKey
  onToggleDate: (dateKey: DateKey) => void
}

export const HistoryCalendar = memo(function HistoryCalendar({
  idPrefix,
  completedDates,
  todayKey,
  onToggleDate,
}: HistoryCalendarProps) {
  const todayParts = useMemo(() => {
    const dt = parseLocalDateKey(todayKey)
    return { year: dt.getFullYear(), month: dt.getMonth() }
  }, [todayKey])

  const [view, setView] = useState(() => ({
    year: todayParts.year,
    month: todayParts.month,
  }))

  const isCurrentMonth = view.year === todayParts.year && view.month === todayParts.month

  const cells = useMemo(
    () => getMonthCalendarCells(view.year, view.month),
    [view.month, view.year],
  )

  const completedInMonth = useMemo(() => {
    let count = 0
    for (const cell of cells) {
      if (cell.dateKey && completedDates.has(cell.dateKey)) {
        count += 1
      }
    }
    return count
  }, [cells, completedDates])

  const handlePrevMonth = () => {
    setView((prev) =>
      prev.month === 0 ? { year: prev.year - 1, month: 11 } : { year: prev.year, month: prev.month - 1 },
    )
  }

  const handleNextMonth = () => {
    if (isCurrentMonth) return
    setView((prev) =>
      prev.month === 11 ? { year: prev.year + 1, month: 0 } : { year: prev.year, month: prev.month + 1 },
    )
  }

  const handleJumpToday = () => {
    setView({ year: todayParts.year, month: todayParts.month })
  }

  return (
    <section
      aria-label="History calendar"
      className="rounded-m3-xl border border-outline-variant/45 bg-surface-low p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <button
          id={`${idPrefix}-cal-prev`}
          type="button"
          onClick={handlePrevMonth}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant active:bg-surface-high"
          aria-label="Previous month"
        >
          <ChevronLeftIcon size={20} />
        </button>

        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-on-surface">
            {formatMonthYear(view.year, view.month)}
          </h2>
          {!isCurrentMonth && (
            <button
              id={`${idPrefix}-cal-today`}
              type="button"
              onClick={handleJumpToday}
              className="rounded-full bg-secondary-container px-2.5 py-0.5 text-[11px] font-semibold text-on-secondary-container"
            >
              Today
            </button>
          )}
        </div>

        <button
          id={`${idPrefix}-cal-next`}
          type="button"
          onClick={handleNextMonth}
          disabled={isCurrentMonth}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant active:bg-surface-high disabled:opacity-30"
          aria-label="Next month"
        >
          <ChevronRightIcon size={20} />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-y-1 text-center">
        {WEEKDAY_HEADERS.map((label) => (
          <div
            key={label}
            className="py-1 text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant"
          >
            {label}
          </div>
        ))}

        {cells.map((cell, idx) => {
          if (!cell.dateKey || cell.dayNumber === null) {
            return <div key={`empty-${idx}`} className="h-10" aria-hidden="true" />
          }

          const dateKey = cell.dateKey
          const isFuture = dateKey > todayKey
          const isToday = dateKey === todayKey
          const isDone = completedDates.has(dateKey)

          let styleClasses = 'text-on-surface active:bg-surface-high'
          if (isFuture) {
            styleClasses = 'text-on-surface-variant/35 cursor-default'
          } else if (isDone && isToday) {
            styleClasses =
              'bg-primary text-on-primary ring-2 ring-primary/40 ring-offset-2 ring-offset-surface-low font-semibold'
          } else if (isDone) {
            styleClasses = 'bg-primary text-on-primary font-semibold'
          } else if (isToday) {
            styleClasses = 'border-2 border-primary text-primary font-semibold'
          }

          return (
            <div key={dateKey} className="flex items-center justify-center py-0.5">
              <button
                type="button"
                disabled={isFuture}
                onClick={() => onToggleDate(dateKey)}
                aria-pressed={isDone}
                aria-label={`${dateKey}${isToday ? ' (Today)' : ''}: ${isDone ? 'completed' : 'not completed'}`}
                className={`flex h-10 w-10 items-center justify-center rounded-full text-sm tabular-nums ${styleClasses}`}
              >
                {cell.dayNumber}
              </button>
            </div>
          )
        })}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-outline-variant/40 pt-3 text-xs text-on-surface-variant">
        <span>Tap any past date to toggle</span>
        <span className="font-semibold text-on-surface tabular-nums">
          {completedInMonth} {completedInMonth === 1 ? 'day' : 'days'} logged
        </span>
      </div>
    </section>
  )
})
