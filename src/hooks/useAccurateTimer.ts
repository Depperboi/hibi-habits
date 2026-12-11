import { useCallback, useEffect, useState } from 'react'
import type { TimedHabitId } from '../types/app'
import type { PersistedTimerState, TimerMode } from '../types/timer'
import {
  createDefaultTimerState,
  getTimerStorageKey,
  readStorageJson,
  sanitizeTimerState,
  writeStorageJson,
} from '../utils/storage'
import { computeTimerSnapshot, reconcileTimerState } from '../utils/timerMath'
import { publishTimerStatus } from './timerStatusStore'

export interface CapturedTimerSession {
  startedAt: number
  endedAt: number
  durationMs: number
}

function loadAndReconcileTimer(
  storageKey: string,
  defaultDurationMs: number,
  now: number,
): PersistedTimerState {
  const raw = readStorageJson<unknown>(storageKey, null)
  const sanitized = sanitizeTimerState(raw, defaultDurationMs)
  const reconciled = reconcileTimerState(sanitized, now)
  if (reconciled.changed) {
    writeStorageJson(storageKey, reconciled.state)
  }
  return reconciled.state
}

export function useAccurateTimer(habitId: TimedHabitId, defaultMinutes: number = 25) {
  const storageKey = getTimerStorageKey(habitId)
  const defaultDurationMs = defaultMinutes * 60_000

  const [state, setState] = useState<PersistedTimerState>(() =>
    loadAndReconcileTimer(storageKey, defaultDurationMs, Date.now()),
  )
  const [nowMs, setNowMs] = useState<number>(() => Date.now())

  const persistState = useCallback(
    (next: PersistedTimerState) => {
      writeStorageJson(storageKey, next)
      publishTimerStatus(habitId, next.status)
    },
    [habitId, storageKey],
  )

  useEffect(() => {
    publishTimerStatus(habitId, state.status)
  }, [habitId, state.status])

  // Drive foreground display updates only while actively running, and reconcile immediately
  // whenever the tab returns from device sleep, backgrounding, or bfcache.
  useEffect(() => {
    if (state.status !== 'running') {
      return
    }

    let timeoutId: number | null = null

    const clearScheduled = () => {
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId)
        timeoutId = null
      }
    }

    const syncAndSchedule = () => {
      clearScheduled()
      const now = Date.now()
      const snap = computeTimerSnapshot(state, now)

      if (snap.isExpired) {
        const completed: PersistedTimerState = {
          ...state,
          status: 'completed',
          accumulatedMs: state.durationMs,
          startedAt: null,
          targetEndAt: state.targetEndAt ?? now,
        }
        persistState(completed)
        setState(completed)
        setNowMs(now)
        if (document.visibilityState === 'visible' && typeof navigator.vibrate === 'function') {
          try {
            navigator.vibrate([120, 60, 120])
          } catch {
            // Ignore vibration permission restrictions.
          }
        }
        return
      }

      setNowMs(now)

      if (document.visibilityState === 'visible') {
        let nextTickDelay = 1000
        if (state.mode === 'countdown') {
          const remainder = snap.remainingMs % 1000
          nextTickDelay = (remainder === 0 ? 1000 : remainder) + 20
        } else {
          nextTickDelay = 1000 - (snap.elapsedMs % 1000) + 20
        }
        timeoutId = window.setTimeout(syncAndSchedule, Math.max(80, Math.min(1050, nextTickDelay)))
      }
    }

    const handleWake = () => {
      if (document.visibilityState === 'visible') {
        syncAndSchedule()
      } else {
        clearScheduled()
      }
    }

    const handleStorageSync = (event: StorageEvent) => {
      if (event.key === storageKey) {
        const reconciled = loadAndReconcileTimer(storageKey, defaultDurationMs, Date.now())
        setState(reconciled)
        setNowMs(Date.now())
        publishTimerStatus(habitId, reconciled.status)
      }
    }

    syncAndSchedule()

    document.addEventListener('visibilitychange', handleWake)
    window.addEventListener('focus', handleWake)
    window.addEventListener('pageshow', handleWake)
    window.addEventListener('storage', handleStorageSync)

    return () => {
      clearScheduled()
      document.removeEventListener('visibilitychange', handleWake)
      window.removeEventListener('focus', handleWake)
      window.removeEventListener('pageshow', handleWake)
      window.removeEventListener('storage', handleStorageSync)
    }
  }, [defaultDurationMs, habitId, persistState, state, storageKey])

  const start = useCallback(() => {
    const now = Date.now()
    setState((prev) => {
      const next: PersistedTimerState = {
        ...prev,
        status: 'running',
        accumulatedMs: 0,
        startedAt: now,
        targetEndAt: prev.mode === 'countdown' ? now + prev.durationMs : null,
        sessionCreatedAt: now,
      }
      persistState(next)
      return next
    })
    setNowMs(now)
  }, [persistState])

  const pause = useCallback(() => {
    const now = Date.now()
    setState((prev) => {
      if (prev.status !== 'running') return prev
      const snap = computeTimerSnapshot(prev, now)
      if (snap.isExpired) {
        const completed: PersistedTimerState = {
          ...prev,
          status: 'completed',
          accumulatedMs: prev.durationMs,
          startedAt: null,
          targetEndAt: prev.targetEndAt ?? now,
        }
        persistState(completed)
        return completed
      }
      const next: PersistedTimerState = {
        ...prev,
        status: 'paused',
        accumulatedMs: snap.elapsedMs,
        startedAt: null,
        targetEndAt: null,
      }
      persistState(next)
      return next
    })
    setNowMs(now)
  }, [persistState])

  const resume = useCallback(() => {
    const now = Date.now()
    setState((prev) => {
      if (prev.status !== 'paused') return prev
      const remaining = Math.max(0, prev.durationMs - prev.accumulatedMs)
      if (prev.mode === 'countdown' && remaining <= 0) {
        const completed: PersistedTimerState = {
          ...prev,
          status: 'completed',
          accumulatedMs: prev.durationMs,
          startedAt: null,
          targetEndAt: now,
        }
        persistState(completed)
        return completed
      }
      const next: PersistedTimerState = {
        ...prev,
        status: 'running',
        startedAt: now,
        targetEndAt: prev.mode === 'countdown' ? now + remaining : null,
        sessionCreatedAt: prev.sessionCreatedAt ?? now,
      }
      persistState(next)
      return next
    })
    setNowMs(now)
  }, [persistState])

  const reset = useCallback(() => {
    setState((prev) => {
      const next: PersistedTimerState = {
        ...createDefaultTimerState(prev.durationMs),
        mode: prev.mode,
      }
      persistState(next)
      return next
    })
    setNowMs(Date.now())
  }, [persistState])

  const setMode = useCallback(
    (mode: TimerMode) => {
      setState((prev) => {
        if (prev.status !== 'idle' || prev.mode === mode) return prev
        const next: PersistedTimerState = {
          ...prev,
          mode,
        }
        persistState(next)
        return next
      })
    },
    [persistState],
  )

  const setDurationMinutes = useCallback(
    (minutes: number) => {
      const clamped = Math.max(1, Math.min(240, Math.round(minutes)))
      const durationMs = clamped * 60_000
      setState((prev) => {
        if (prev.status !== 'idle') return prev
        const next: PersistedTimerState = {
          ...prev,
          durationMs,
        }
        persistState(next)
        return next
      })
    },
    [persistState],
  )

  const finishAndCapture = useCallback((): CapturedTimerSession | null => {
    const now = Date.now()
    const snap = computeTimerSnapshot(state, now)
    const durationMs = snap.elapsedMs

    const nextIdle: PersistedTimerState = {
      ...createDefaultTimerState(state.durationMs),
      mode: state.mode,
    }
    persistState(nextIdle)
    setState(nextIdle)
    setNowMs(now)

    if (durationMs < 1000) {
      return null
    }

    const endedAt =
      state.mode === 'countdown' && state.targetEndAt !== null && now >= state.targetEndAt
        ? state.targetEndAt
        : now
    const startedAt = state.sessionCreatedAt ?? Math.max(0, endedAt - durationMs)

    return {
      startedAt,
      endedAt,
      durationMs,
    }
  }, [persistState, state])

  const snapshot = computeTimerSnapshot(state, nowMs)
  const displayMs = state.mode === 'countdown' ? snapshot.remainingMs : snapshot.elapsedMs
  const progressRatio =
    state.mode === 'countdown' && state.durationMs > 0
      ? Math.min(1, Math.max(0, snapshot.elapsedMs / state.durationMs))
      : 0

  return {
    mode: state.mode,
    status: state.status,
    durationMs: state.durationMs,
    elapsedMs: snapshot.elapsedMs,
    remainingMs: snapshot.remainingMs,
    displayMs,
    progressRatio,
    start,
    pause,
    resume,
    reset,
    setMode,
    setDurationMinutes,
    finishAndCapture,
  }
}
