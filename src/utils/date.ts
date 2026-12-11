import type { DateKey } from '../types/habit'

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

const displayDateFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
})

const monthYearFormatter = new Intl.DateTimeFormat(undefined, {
  month: 'long',
  year: 'numeric',
})

const shortMonthDayFormatter = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
})

const shortMonthDayYearFormatter = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

const weekdayNarrowLabels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const

export function isValidDateKey(value: unknown): value is DateKey {
  if (typeof value !== 'string' || !DATE_KEY_PATTERN.test(value)) {
    return false
  }
  const [y, m, d] = value.split('-').map(Number)
  const dt = new Date(y, m - 1, d, 12, 0, 0, 0)
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d
}

export function getLocalDateKey(date: Date = new Date()): DateKey {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseLocalDateKey(dateKey: DateKey): Date {
  const [year, month, day] = dateKey.split('-').map(Number)
  // Noon local time avoids DST transition edge cases when adding or subtracting days.
  return new Date(year, month - 1, day, 12, 0, 0, 0)
}

export function addDaysToDateKey(dateKey: DateKey, deltaDays: number): DateKey {
  const dt = parseLocalDateKey(dateKey)
  dt.setDate(dt.getDate() + deltaDays)
  return getLocalDateKey(dt)
}

export function getRecentDateKeys(count: number, endDateKey: DateKey): DateKey[] {
  const result: DateKey[] = []
  for (let i = count - 1; i >= 0; i -= 1) {
    result.push(addDaysToDateKey(endDateKey, -i))
  }
  return result
}

export interface CalendarCell {
  dateKey: DateKey | null
  dayNumber: number | null
}

/** Builds a Monday-first grid of cells for a given year and 0-indexed month. */
export function getMonthCalendarCells(year: number, monthIndex: number): CalendarCell[] {
  const firstDay = new Date(year, monthIndex, 1, 12, 0, 0, 0)
  const daysInMonth = new Date(year, monthIndex + 1, 0, 12, 0, 0, 0).getDate()

  // Convert JS Sunday=0..Saturday=6 into Monday=0..Sunday=6
  const leadingEmpty = (firstDay.getDay() + 6) % 7
  const cells: CalendarCell[] = []

  for (let i = 0; i < leadingEmpty; i += 1) {
    cells.push({ dateKey: null, dayNumber: null })
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const dt = new Date(year, monthIndex, day, 12, 0, 0, 0)
    cells.push({
      dateKey: getLocalDateKey(dt),
      dayNumber: day,
    })
  }

  const remainder = cells.length % 7
  if (remainder !== 0) {
    const trailing = 7 - remainder
    for (let i = 0; i < trailing; i += 1) {
      cells.push({ dateKey: null, dayNumber: null })
    }
  }

  return cells
}

export function formatHeaderDate(dateKey: DateKey): string {
  return displayDateFormatter.format(parseLocalDateKey(dateKey))
}

export function formatMonthYear(year: number, monthIndex: number): string {
  return monthYearFormatter.format(new Date(year, monthIndex, 1, 12, 0, 0, 0))
}

export function getWeekdayShortLetter(dateKey: DateKey): string {
  return weekdayNarrowLabels[parseLocalDateKey(dateKey).getDay()]
}

export function getDayOfMonth(dateKey: DateKey): number {
  return Number(dateKey.slice(8, 10))
}

export function formatRelativeDateHeading(dateKey: DateKey, todayKey: DateKey): string {
  if (dateKey === todayKey) return 'Today'
  if (dateKey === addDaysToDateKey(todayKey, -1)) return 'Yesterday'

  const target = parseLocalDateKey(dateKey)
  const today = parseLocalDateKey(todayKey)
  if (target.getFullYear() === today.getFullYear()) {
    return shortMonthDayFormatter.format(target)
  }
  return shortMonthDayYearFormatter.format(target)
}

export function msUntilNextLocalMidnight(now: Date = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1, 0)
  return Math.max(1000, next.getTime() - now.getTime())
}
