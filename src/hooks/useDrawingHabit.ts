import { useCallback, useMemo, useState } from 'react'
import type { DateKey, DrawingHabitData, SessionEntry } from '../types/habit'
import { getLocalDateKey } from '../utils/date'
import { createId } from '../utils/format'
import {
  STORAGE_KEYS,
  readStorageJson,
  sanitizeDrawingData,
  writeStorageJson,
} from '../utils/storage'
import { calculateStreakStats } from '../utils/streak'
import type { NewSessionInput } from './useSessionHabit'

export function useDrawingHabit(todayKey: DateKey) {
  const [data, setData] = useState<DrawingHabitData>(() =>
    sanitizeDrawingData(readStorageJson<unknown>(STORAGE_KEYS.drawingData, null)),
  )

  const toggleDate = useCallback(
    (dateKey: DateKey) => {
      if (dateKey > todayKey) return
      setData((prev) => {
        const exists = prev.checkIns.includes(dateKey)
        const nextCheckIns = exists
          ? prev.checkIns.filter((d) => d !== dateKey)
          : [...prev.checkIns, dateKey].sort()
        const next: DrawingHabitData = {
          ...prev,
          checkIns: nextCheckIns,
        }
        writeStorageJson(STORAGE_KEYS.drawingData, next)
        return next
      })
    },
    [todayKey],
  )

  const toggleToday = useCallback(() => {
    toggleDate(todayKey)
  }, [todayKey, toggleDate])

  const addTimedSession = useCallback((input: NewSessionInput) => {
    if (!Number.isFinite(input.durationMs) || input.durationMs < 1000) return
    const dateKey = getLocalDateKey(new Date(input.endedAt))
    const entry: SessionEntry = {
      id: createId(),
      dateKey,
      startedAt: input.startedAt,
      endedAt: input.endedAt,
      durationMs: Math.round(input.durationMs),
      note: input.note?.trim() ? input.note.trim() : undefined,
    }

    setData((prev) => {
      const nextCheckIns = prev.checkIns.includes(dateKey)
        ? prev.checkIns
        : [...prev.checkIns, dateKey].sort()
      const nextSessions = [entry, ...prev.sessions].sort((a, b) => b.endedAt - a.endedAt)
      const next: DrawingHabitData = {
        checkIns: nextCheckIns,
        sessions: nextSessions,
      }
      writeStorageJson(STORAGE_KEYS.drawingData, next)
      return next
    })
  }, [])

  const deleteSession = useCallback((id: string) => {
    setData((prev) => {
      const next: DrawingHabitData = {
        ...prev,
        sessions: prev.sessions.filter((item) => item.id !== id),
      }
      writeStorageJson(STORAGE_KEYS.drawingData, next)
      return next
    })
  }, [])

  const checkInSet = useMemo(() => new Set<DateKey>(data.checkIns), [data.checkIns])

  const streak = useMemo(
    () => calculateStreakStats(checkInSet, todayKey),
    [checkInSet, todayKey],
  )

  const todayTotalMs = useMemo(() => {
    let total = 0
    for (const s of data.sessions) {
      if (s.dateKey === todayKey) total += s.durationMs
    }
    return total
  }, [data.sessions, todayKey])

  return {
    checkInSet,
    sessions: data.sessions,
    streak,
    todayTotalMs,
    toggleToday,
    toggleDate,
    addTimedSession,
    deleteSession,
  }
}
