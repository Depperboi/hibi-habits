import { useCallback, useMemo, useState } from 'react'
import type { DateKey, SessionEntry } from '../types/habit'
import { getLocalDateKey } from '../utils/date'
import { createId } from '../utils/format'
import { readStorageJson, sanitizeSessions, writeStorageJson } from '../utils/storage'
import { calculateStreakStats } from '../utils/streak'

export interface NewSessionInput {
  startedAt: number
  endedAt: number
  durationMs: number
  note?: string
}

export function useSessionHabit(storageKey: string, todayKey: DateKey) {
  const [sessions, setSessions] = useState<SessionEntry[]>(() =>
    sanitizeSessions(readStorageJson<unknown>(storageKey, [])),
  )

  const addSession = useCallback(
    (input: NewSessionInput) => {
      if (!Number.isFinite(input.durationMs) || input.durationMs < 1000) return
      const entry: SessionEntry = {
        id: createId(),
        dateKey: getLocalDateKey(new Date(input.endedAt)),
        startedAt: input.startedAt,
        endedAt: input.endedAt,
        durationMs: Math.round(input.durationMs),
        note: input.note?.trim() ? input.note.trim() : undefined,
      }

      setSessions((prev) => {
        const next = [entry, ...prev].sort((a, b) => b.endedAt - a.endedAt)
        writeStorageJson(storageKey, next)
        return next
      })
    },
    [storageKey],
  )

  const addManualSession = useCallback(
    (minutes: number, note?: string) => {
      const clamped = Math.max(1, Math.min(720, Math.round(minutes)))
      const durationMs = clamped * 60_000
      const now = Date.now()
      addSession({
        startedAt: now - durationMs,
        endedAt: now,
        durationMs,
        note,
      })
    },
    [addSession],
  )

  const deleteSession = useCallback(
    (id: string) => {
      setSessions((prev) => {
        const next = prev.filter((item) => item.id !== id)
        writeStorageJson(storageKey, next)
        return next
      })
    },
    [storageKey],
  )

  const activeDateKeys = useMemo(() => {
    const set = new Set<DateKey>()
    for (const s of sessions) {
      set.add(s.dateKey)
    }
    return set
  }, [sessions])

  const streak = useMemo(
    () => calculateStreakStats(activeDateKeys, todayKey),
    [activeDateKeys, todayKey],
  )

  const todayStats = useMemo(() => {
    let totalMs = 0
    let count = 0
    for (const s of sessions) {
      if (s.dateKey === todayKey) {
        totalMs += s.durationMs
        count += 1
      }
    }
    return { totalMs, count }
  }, [sessions, todayKey])

  return {
    sessions,
    activeDateKeys,
    streak,
    todayTotalMs: todayStats.totalMs,
    todaySessionCount: todayStats.count,
    addSession,
    addManualSession,
    deleteSession,
  }
}
