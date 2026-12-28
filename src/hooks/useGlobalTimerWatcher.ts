import { useEffect } from 'react'
import type { TimedHabitId } from '../types/app'
import {
  getTimerStorageKey,
  readStorageJson,
  sanitizeTimerState,
  writeStorageJson,
} from '../utils/storage'
import { notifyTimerCompleted } from '../utils/timerAlerts'
import { reconcileTimerState } from '../utils/timerMath'
import { publishTimerStatus, type TimerStatusMap } from './timerStatusStore'

const TIMED_HABITS: readonly TimedHabitId[] = ['japanese', 'reading', 'drawing', 'voice']
// Don't unexpectedly chime if a forgotten timer finished more than 15 minutes before waking the app.
const MAX_STALE_CHIME_AGE_MS = 15 * 60_000
const MAX_TIMEOUT_MS = 2_147_000_000

/**
 * Watches all running countdown timers across every habit tab using a single lightweight
 * scheduled timeout so the gentle completion chime fires even while on another Hibi tab
 * (such as Kotobashi flashcards) or while the browser tab is backgrounded.
 */
export function useGlobalTimerWatcher(timerStatuses: TimerStatusMap): void {
  useEffect(() => {
    let timeoutId: number | null = null

    const clearScheduled = () => {
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId)
        timeoutId = null
      }
    }

    const checkAndSchedule = () => {
      clearScheduled()
      const now = Date.now()
      let earliestEndAt: number | null = null

      for (const habitId of TIMED_HABITS) {
        const storageKey = getTimerStorageKey(habitId)
        const raw = readStorageJson<unknown>(storageKey, null)
        if (!raw) continue
        const state = sanitizeTimerState(raw, 25 * 60_000)
        if (state.status !== 'running' || state.mode !== 'countdown' || state.targetEndAt === null) {
          continue
        }

        if (now >= state.targetEndAt) {
          const reconciled = reconcileTimerState(state, now)
          if (reconciled.changed) {
            writeStorageJson(storageKey, reconciled.state)
          }
          publishTimerStatus(habitId, reconciled.state.status)

          if (now - state.targetEndAt <= MAX_STALE_CHIME_AGE_MS) {
            notifyTimerCompleted(habitId, state.durationMs, state.targetEndAt)
          }
        } else if (earliestEndAt === null || state.targetEndAt < earliestEndAt) {
          earliestEndAt = state.targetEndAt
        }
      }

      if (earliestEndAt !== null) {
        // +120 ms gives a mounted foreground useAccurateTimer first crack at updating its local state.
        const delay = Math.max(40, Math.min(MAX_TIMEOUT_MS, earliestEndAt - now + 120))
        timeoutId = window.setTimeout(checkAndSchedule, delay)
      }
    }

    const handleWake = () => {
      if (document.visibilityState === 'visible') {
        checkAndSchedule()
      }
    }

    checkAndSchedule()

    document.addEventListener('visibilitychange', handleWake)
    window.addEventListener('focus', handleWake)
    window.addEventListener('pageshow', handleWake)

    return () => {
      clearScheduled()
      document.removeEventListener('visibilitychange', handleWake)
      window.removeEventListener('focus', handleWake)
      window.removeEventListener('pageshow', handleWake)
    }
  }, [timerStatuses])
}
