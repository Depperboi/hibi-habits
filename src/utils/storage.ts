import type { TimedHabitId } from '../types/app'
import type { DrawingHabitData, SessionEntry } from '../types/habit'
import type { PersistedTimerState, TimerStatus } from '../types/timer'
import { isValidDateKey } from './date'

export const STORAGE_KEYS = {
  theme: 'hibi_theme_v1',
  palette: 'hibi_palette_v1',
  activeTab: 'hibi_tab_v1',
  japaneseSubTab: 'hibi_japanese_subtab_v1',
  kotobashiState: 'hibi_kotobashi_v1',
  japaneseSessions: 'hibi_sessions_japanese_v1',
  readingSessions: 'hibi_sessions_reading_v1',
  voiceSessions: 'hibi_sessions_voice_v1',
  drawingData: 'hibi_drawing_v1',
  journalingCheckIns: 'hibi_journaling_v1',
  dailyGoals: 'hibi_daily_goals_v1',
  voicePitchPrefs: 'hibi_voice_pitch_v1',
  timerAlerts: 'hibi_timer_alerts_v1',
  timerPrefix: 'hibi_timer_v1_',
} as const

export function getTimerStorageKey(habitId: TimedHabitId): string {
  return `${STORAGE_KEYS.timerPrefix}${habitId}`
}

export function readStorageJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    if (raw === null) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function writeStorageJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage quota or private-mode write errors gracefully.
  }
}

export function readStorageString(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

export function writeStorageString(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // Ignore storage write errors gracefully.
  }
}

export function sanitizeSessions(raw: unknown): SessionEntry[] {
  if (!Array.isArray(raw)) return []
  const cleaned: SessionEntry[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const rec = item as Record<string, unknown>
    if (
      typeof rec.id === 'string' &&
      isValidDateKey(rec.dateKey) &&
      typeof rec.startedAt === 'number' &&
      Number.isFinite(rec.startedAt) &&
      typeof rec.endedAt === 'number' &&
      Number.isFinite(rec.endedAt) &&
      typeof rec.durationMs === 'number' &&
      Number.isFinite(rec.durationMs) &&
      rec.durationMs > 0
    ) {
      cleaned.push({
        id: rec.id,
        dateKey: rec.dateKey,
        startedAt: rec.startedAt,
        endedAt: rec.endedAt,
        durationMs: rec.durationMs,
        note: typeof rec.note === 'string' && rec.note.trim().length > 0 ? rec.note.trim() : undefined,
      })
    }
  }
  return cleaned.sort((a, b) => b.endedAt - a.endedAt)
}

export function sanitizeDateKeyList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  const set = new Set<string>()
  for (const item of raw) {
    if (isValidDateKey(item)) {
      set.add(item)
    }
  }
  return Array.from(set).sort()
}

export function sanitizeDrawingData(raw: unknown): DrawingHabitData {
  if (!raw || typeof raw !== 'object') {
    return { checkIns: [], sessions: [] }
  }
  const rec = raw as Record<string, unknown>
  return {
    checkIns: sanitizeDateKeyList(rec.checkIns),
    sessions: sanitizeSessions(rec.sessions),
  }
}

export function createDefaultTimerState(defaultDurationMs: number): PersistedTimerState {
  return {
    mode: 'stopwatch',
    status: 'idle',
    durationMs: defaultDurationMs,
    accumulatedMs: 0,
    startedAt: null,
    targetEndAt: null,
    sessionCreatedAt: null,
  }
}

export function sanitizeTimerState(
  raw: unknown,
  defaultDurationMs: number,
): PersistedTimerState {
  if (!raw || typeof raw !== 'object') {
    return createDefaultTimerState(defaultDurationMs)
  }
  const rec = raw as Record<string, unknown>
  const mode = rec.mode === 'countdown' ? 'countdown' : 'stopwatch'
  const status: TimerStatus =
    rec.status === 'running' || rec.status === 'paused' || rec.status === 'completed'
      ? rec.status
      : 'idle'
  const durationMs =
    typeof rec.durationMs === 'number' && Number.isFinite(rec.durationMs) && rec.durationMs >= 60_000
      ? rec.durationMs
      : defaultDurationMs
  const accumulatedMs =
    typeof rec.accumulatedMs === 'number' && Number.isFinite(rec.accumulatedMs) && rec.accumulatedMs >= 0
      ? rec.accumulatedMs
      : 0
  const startedAt =
    typeof rec.startedAt === 'number' && Number.isFinite(rec.startedAt) ? rec.startedAt : null
  const targetEndAt =
    typeof rec.targetEndAt === 'number' && Number.isFinite(rec.targetEndAt) ? rec.targetEndAt : null
  const sessionCreatedAt =
    typeof rec.sessionCreatedAt === 'number' && Number.isFinite(rec.sessionCreatedAt)
      ? rec.sessionCreatedAt
      : null

  // Guard against inconsistent running state missing startedAt
  if (status === 'running' && startedAt === null) {
    return createDefaultTimerState(durationMs)
  }

  return {
    mode,
    status,
    durationMs,
    accumulatedMs,
    startedAt,
    targetEndAt,
    sessionCreatedAt,
  }
}
