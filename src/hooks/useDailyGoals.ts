import { useCallback, useState } from 'react'
import type { TimedHabitId } from '../types/app'
import { STORAGE_KEYS, readStorageJson, writeStorageJson } from '../utils/storage'

export type DailyGoalMap = Partial<Record<TimedHabitId, number>>

const VALID_HABIT_IDS: readonly TimedHabitId[] = ['japanese', 'reading', 'drawing', 'voice']

export function sanitizeDailyGoals(raw: unknown): DailyGoalMap {
  if (!raw || typeof raw !== 'object') return {}
  const obj = raw as Record<string, unknown>
  const cleaned: DailyGoalMap = {}
  for (const id of VALID_HABIT_IDS) {
    const val = obj[id]
    if (typeof val === 'number' && Number.isFinite(val) && val >= 5 && val <= 480) {
      cleaned[id] = Math.round(val)
    }
  }
  return cleaned
}

export function readDailyGoals(): DailyGoalMap {
  return sanitizeDailyGoals(readStorageJson<unknown>(STORAGE_KEYS.dailyGoals, {}))
}

export function writeDailyGoals(goals: DailyGoalMap): void {
  writeStorageJson(STORAGE_KEYS.dailyGoals, sanitizeDailyGoals(goals))
}

export function useDailyGoal(habitId: TimedHabitId) {
  const [goalMinutes, setGoalState] = useState<number | null>(() => {
    const map = readDailyGoals()
    return map[habitId] ?? null
  })

  const setGoalMinutes = useCallback(
    (minutes: number | null) => {
      const nextVal =
        minutes !== null && Number.isFinite(minutes) && minutes >= 5
          ? Math.min(480, Math.round(minutes))
          : null
      setGoalState(nextVal)
      const current = readDailyGoals()
      if (nextVal === null) {
        delete current[habitId]
      } else {
        current[habitId] = nextVal
      }
      writeDailyGoals(current)
    },
    [habitId],
  )

  return { goalMinutes, setGoalMinutes }
}
