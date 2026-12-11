import type { DateKey, StreakStats } from '../types/habit'
import { addDaysToDateKey, isValidDateKey } from './date'

/**
 * Calculates current streak, best streak, total unique active days, and today's status.
 * Current streak stays alive if yesterday was completed and today is still in progress.
 */
export function calculateStreakStats(
  completedDateKeys: Iterable<DateKey>,
  todayKey: DateKey,
): StreakStats {
  const uniqueSet = new Set<DateKey>()
  for (const key of completedDateKeys) {
    if (isValidDateKey(key) && key <= todayKey) {
      uniqueSet.add(key)
    }
  }

  const completedToday = uniqueSet.has(todayKey)
  const yesterdayKey = addDaysToDateKey(todayKey, -1)

  let current = 0
  if (completedToday || uniqueSet.has(yesterdayKey)) {
    let cursor = completedToday ? todayKey : yesterdayKey
    while (uniqueSet.has(cursor)) {
      current += 1
      cursor = addDaysToDateKey(cursor, -1)
    }
  }

  let best = 0
  if (uniqueSet.size > 0) {
    const sorted = Array.from(uniqueSet).sort()
    let run = 1
    best = 1
    for (let i = 1; i < sorted.length; i += 1) {
      if (addDaysToDateKey(sorted[i - 1], 1) === sorted[i]) {
        run += 1
        if (run > best) best = run
      } else {
        run = 1
      }
    }
  }

  return {
    current,
    best,
    totalDays: uniqueSet.size,
    completedToday,
  }
}
