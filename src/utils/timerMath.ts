import type { PersistedTimerState } from '../types/timer'

export interface ComputedTimerSnapshot {
  elapsedMs: number
  remainingMs: number
  isExpired: boolean
}

/**
 * Computes exact elapsed and remaining milliseconds from persisted epoch timestamps
 * against the supplied current epoch time (`Date.now()`).
 */
export function computeTimerSnapshot(
  state: PersistedTimerState,
  now: number,
): ComputedTimerSnapshot {
  if (state.status === 'idle') {
    return {
      elapsedMs: 0,
      remainingMs: state.durationMs,
      isExpired: false,
    }
  }

  if (state.status === 'paused') {
    const elapsedMs = Math.max(0, state.accumulatedMs)
    const remainingMs = Math.max(0, state.durationMs - elapsedMs)
    return {
      elapsedMs,
      remainingMs,
      isExpired: false,
    }
  }

  if (state.status === 'completed') {
    return {
      elapsedMs: state.mode === 'countdown' ? state.durationMs : state.accumulatedMs,
      remainingMs: 0,
      isExpired: true,
    }
  }

  // status === 'running'
  if (state.mode === 'countdown' && state.targetEndAt !== null) {
    const remainingMs = Math.max(0, state.targetEndAt - now)
    const elapsedMs = Math.min(state.durationMs, Math.max(0, state.durationMs - remainingMs))
    return {
      elapsedMs,
      remainingMs,
      isExpired: now >= state.targetEndAt,
    }
  }

  const runningDelta = state.startedAt !== null ? Math.max(0, now - state.startedAt) : 0
  return {
    elapsedMs: state.accumulatedMs + runningDelta,
    remainingMs: 0,
    isExpired: false,
  }
}

/**
 * Transitions a running countdown to `completed` if `now` has reached or passed `targetEndAt`.
 */
export function reconcileTimerState(
  state: PersistedTimerState,
  now: number,
): { state: PersistedTimerState; changed: boolean } {
  if (
    state.status === 'running' &&
    state.mode === 'countdown' &&
    state.targetEndAt !== null &&
    now >= state.targetEndAt
  ) {
    return {
      changed: true,
      state: {
        ...state,
        status: 'completed',
        accumulatedMs: state.durationMs,
        startedAt: null,
        targetEndAt: state.targetEndAt,
      },
    }
  }
  return { state, changed: false }
}
