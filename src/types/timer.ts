export type TimerMode = 'stopwatch' | 'countdown'

export type TimerStatus = 'idle' | 'running' | 'paused' | 'completed'

export interface PersistedTimerState {
  mode: TimerMode
  status: TimerStatus
  /** Target length in milliseconds for countdown mode. */
  durationMs: number
  /** Accumulated active milliseconds prior to the current running segment. */
  accumulatedMs: number
  /** Epoch timestamp (Date.now()) when the current running segment began, or null. */
  startedAt: number | null
  /** Epoch timestamp (Date.now()) when a running countdown hits zero, or null. */
  targetEndAt: number | null
  /** Epoch timestamp (Date.now()) when this session originally started, or null. */
  sessionCreatedAt: number | null
}
