import { useCallback, useMemo, useState } from 'react'
import type { DateKey } from '../types/habit'
import {
  STORAGE_KEYS,
  readStorageJson,
  sanitizeDateKeyList,
  writeStorageJson,
} from '../utils/storage'
import { calculateStreakStats } from '../utils/streak'

/**
 * Simple daily check-in and streak state for Journaling (no text editor or entries).
 */
export function useJournalingHabit(todayKey: DateKey) {
  const [checkIns, setCheckIns] = useState<DateKey[]>(() =>
    sanitizeDateKeyList(readStorageJson<unknown>(STORAGE_KEYS.journalingCheckIns, [])),
  )

  const toggleDate = useCallback(
    (dateKey: DateKey) => {
      if (dateKey > todayKey) return
      setCheckIns((prev) => {
        const exists = prev.includes(dateKey)
        const next = exists
          ? prev.filter((d) => d !== dateKey)
          : [...prev, dateKey].sort()
        writeStorageJson(STORAGE_KEYS.journalingCheckIns, next)
        return next
      })
    },
    [todayKey],
  )

  const toggleToday = useCallback(() => {
    toggleDate(todayKey)
  }, [todayKey, toggleDate])

  const checkInSet = useMemo(() => new Set<DateKey>(checkIns), [checkIns])

  const streak = useMemo(
    () => calculateStreakStats(checkInSet, todayKey),
    [checkInSet, todayKey],
  )

  return {
    checkInSet,
    streak,
    toggleToday,
    toggleDate,
  }
}
