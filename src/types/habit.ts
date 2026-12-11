/** Local calendar date formatted as YYYY-MM-DD in the device's timezone. */
export type DateKey = string

export interface SessionEntry {
  id: string
  dateKey: DateKey
  startedAt: number
  endedAt: number
  durationMs: number
  note?: string
}

export interface StreakStats {
  current: number
  best: number
  totalDays: number
  completedToday: boolean
}

export interface DrawingHabitData {
  checkIns: DateKey[]
  sessions: SessionEntry[]
}
