import { readKotobashiSummary } from '../features/japanese/kotobashi/useKotobashiState'
import { readDailyGoals } from '../hooks/useDailyGoals'
import type { TabId } from '../types/app'
import type { DateKey, SessionEntry } from '../types/habit'
import { getDayOfMonth, getRecentDateKeys } from './date'
import { formatDurationCompact } from './format'
import {
  STORAGE_KEYS,
  readStorageJson,
  sanitizeDateKeyList,
  sanitizeDrawingData,
  sanitizeSessions,
} from './storage'
import { calculateStreakStats } from './streak'

export interface HabitTodayOverview {
  id: TabId
  label: string
  completedToday: boolean
  todayDurationMs: number
  goalMinutes: number | null
  streak: number
  detailText: string
}

export interface HeatmapDay {
  dateKey: DateKey
  dayOfMonth: number
  count: number
  isToday: boolean
}

export interface TodaySummaryData {
  completedCount: number
  totalHabits: number
  todayTotalMs: number
  weeklyTotalMs: number
  kotobashiTodayCards: number
  habits: HabitTodayOverview[]
  heatmap: HeatmapDay[]
}

function buildDateSetFromSessions(sessions: SessionEntry[]): Set<DateKey> {
  const set = new Set<DateKey>()
  for (const s of sessions) {
    set.add(s.dateKey)
  }
  return set
}

function sumDurationForDate(sessions: SessionEntry[], dateKey: DateKey): number {
  let total = 0
  for (const s of sessions) {
    if (s.dateKey === dateKey) total += s.durationMs
  }
  return total
}

function sumDurationForDateSet(sessions: SessionEntry[], allowedDates: Set<DateKey>): number {
  let total = 0
  for (const s of sessions) {
    if (allowedDates.has(s.dateKey)) total += s.durationMs
  }
  return total
}

function formatTimedDetail(
  todayMs: number,
  goalMinutes: number | null,
  extraSuffix?: string,
): string {
  const base =
    goalMinutes !== null
      ? `${todayMs > 0 ? formatDurationCompact(todayMs) : '0m'} / ${goalMinutes}m`
      : todayMs > 0
        ? `${formatDurationCompact(todayMs)} logged`
        : 'Not logged yet'
  return extraSuffix ? `${base} · ${extraSuffix}` : base
}

export function computeTodaySummary(todayKey: DateKey): TodaySummaryData {
  const jpSessions = sanitizeSessions(readStorageJson<unknown>(STORAGE_KEYS.japaneseSessions, []))
  const rdSessions = sanitizeSessions(readStorageJson<unknown>(STORAGE_KEYS.readingSessions, []))
  const vcSessions = sanitizeSessions(readStorageJson<unknown>(STORAGE_KEYS.voiceSessions, []))
  const drawingData = sanitizeDrawingData(readStorageJson<unknown>(STORAGE_KEYS.drawingData, null))
  const journalDates = sanitizeDateKeyList(
    readStorageJson<unknown>(STORAGE_KEYS.journalingCheckIns, []),
  )
  const kotobashi = readKotobashiSummary(todayKey)
  const goals = readDailyGoals()

  const jpSet = buildDateSetFromSessions(jpSessions)
  const rdSet = buildDateSetFromSessions(rdSessions)
  const vcSet = buildDateSetFromSessions(vcSessions)
  const drawSet = new Set<DateKey>(drawingData.checkIns)
  for (const s of drawingData.sessions) drawSet.add(s.dateKey)
  const journalSet = new Set<DateKey>(journalDates)

  const jpTodayMs = sumDurationForDate(jpSessions, todayKey)
  const rdTodayMs = sumDurationForDate(rdSessions, todayKey)
  const vcTodayMs = sumDurationForDate(vcSessions, todayKey)
  const drawTodayMs = sumDurationForDate(drawingData.sessions, todayKey)

  const jpStreak = calculateStreakStats(jpSet, todayKey)
  const rdStreak = calculateStreakStats(rdSet, todayKey)
  const drawStreak = calculateStreakStats(drawSet, todayKey)
  const journalStreak = calculateStreakStats(journalSet, todayKey)
  const vcStreak = calculateStreakStats(vcSet, todayKey)

  const habits: HabitTodayOverview[] = [
    {
      id: 'japanese',
      label: 'Japanese Study',
      completedToday: jpSet.has(todayKey),
      todayDurationMs: jpTodayMs,
      goalMinutes: goals.japanese ?? null,
      streak: jpStreak.current,
      detailText: formatTimedDetail(
        jpTodayMs,
        goals.japanese ?? null,
        kotobashi.todayCount > 0 ? `${kotobashi.todayCount} cards` : undefined,
      ),
    },
    {
      id: 'reading',
      label: 'Reading',
      completedToday: rdSet.has(todayKey),
      todayDurationMs: rdTodayMs,
      goalMinutes: goals.reading ?? null,
      streak: rdStreak.current,
      detailText: formatTimedDetail(rdTodayMs, goals.reading ?? null),
    },
    {
      id: 'drawing',
      label: 'Drawing',
      completedToday: drawSet.has(todayKey),
      todayDurationMs: drawTodayMs,
      goalMinutes: null,
      streak: drawStreak.current,
      detailText: drawSet.has(todayKey)
        ? drawTodayMs > 0
          ? `Drew today · ${formatDurationCompact(drawTodayMs)}`
          : 'Drew today'
        : 'Not checked in yet',
    },
    {
      id: 'journaling',
      label: 'Journaling',
      completedToday: journalSet.has(todayKey),
      todayDurationMs: 0,
      goalMinutes: null,
      streak: journalStreak.current,
      detailText: journalSet.has(todayKey) ? 'Journaled today' : 'Not checked in yet',
    },
    {
      id: 'voice',
      label: 'Voice Training',
      completedToday: vcSet.has(todayKey),
      todayDurationMs: vcTodayMs,
      goalMinutes: goals.voice ?? null,
      streak: vcStreak.current,
      detailText: formatTimedDetail(vcTodayMs, goals.voice ?? null),
    },
  ]

  const recent7Set = new Set(getRecentDateKeys(7, todayKey))
  const weeklyTotalMs =
    sumDurationForDateSet(jpSessions, recent7Set) +
    sumDurationForDateSet(rdSessions, recent7Set) +
    sumDurationForDateSet(drawingData.sessions, recent7Set) +
    sumDurationForDateSet(vcSessions, recent7Set)

  const todayTotalMs = jpTodayMs + rdTodayMs + drawTodayMs + vcTodayMs

  const recent30 = getRecentDateKeys(30, todayKey)
  const heatmap: HeatmapDay[] = recent30.map((dateKey) => {
    let count = 0
    if (jpSet.has(dateKey)) count++
    if (rdSet.has(dateKey)) count++
    if (drawSet.has(dateKey)) count++
    if (journalSet.has(dateKey)) count++
    if (vcSet.has(dateKey)) count++
    return {
      dateKey,
      dayOfMonth: getDayOfMonth(dateKey),
      count,
      isToday: dateKey === todayKey,
    }
  })

  return {
    completedCount: habits.filter((h) => h.completedToday).length,
    totalHabits: habits.length,
    todayTotalMs,
    weeklyTotalMs,
    kotobashiTodayCards: kotobashi.todayCount,
    habits,
    heatmap,
  }
}
