import { useSyncExternalStore } from 'react'
import type { TimedHabitId } from '../types/app'
import type { TimerStatus } from '../types/timer'
import { getTimerStorageKey, readStorageJson, sanitizeTimerState } from '../utils/storage'
import { reconcileTimerState } from '../utils/timerMath'

export type TimerStatusMap = Record<TimedHabitId, TimerStatus>

const TIMED_HABITS: TimedHabitId[] = ['japanese', 'reading', 'drawing', 'voice']

function readInitialStatus(habitId: TimedHabitId): TimerStatus {
  const persisted = sanitizeTimerState(readStorageJson(getTimerStorageKey(habitId), null), 25 * 60_000)
  return reconcileTimerState(persisted, Date.now()).state.status
}

let currentStatuses: TimerStatusMap = {
  japanese: readInitialStatus('japanese'),
  reading: readInitialStatus('reading'),
  drawing: readInitialStatus('drawing'),
  voice: readInitialStatus('voice'),
}

const listeners = new Set<() => void>()

export function publishTimerStatus(habitId: TimedHabitId, status: TimerStatus): void {
  if (currentStatuses[habitId] === status) return
  currentStatuses = {
    ...currentStatuses,
    [habitId]: status,
  }
  for (const listener of listeners) {
    listener()
  }
}

export function refreshAllTimerStatusesFromClock(): void {
  let changed = false
  const next = { ...currentStatuses }
  for (const habitId of TIMED_HABITS) {
    const status = readInitialStatus(habitId)
    if (next[habitId] !== status) {
      next[habitId] = status
      changed = true
    }
  }
  if (changed) {
    currentStatuses = next
    for (const listener of listeners) {
      listener()
    }
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function getSnapshot(): TimerStatusMap {
  return currentStatuses
}

export function useTimerStatuses(): TimerStatusMap {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}
