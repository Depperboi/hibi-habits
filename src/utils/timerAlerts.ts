import { useSyncExternalStore } from 'react'
import type { TimedHabitId } from '../types/app'
import { formatDurationCompact } from './format'
import { STORAGE_KEYS, readStorageJson, writeStorageJson } from './storage'

export interface TimerAlertPrefs {
  chimeEnabled: boolean
  notifyEnabled: boolean
}

export interface TimerCompletionNotice {
  id: string
  habitId: TimedHabitId
  habitLabel: string
  durationMs: number
  completedAt: number
}

const DEFAULT_ALERT_PREFS: TimerAlertPrefs = {
  chimeEnabled: true,
  notifyEnabled: false,
}

const HABIT_LABELS: Record<TimedHabitId, string> = {
  japanese: 'Japanese',
  reading: 'Reading',
  drawing: 'Drawing',
  voice: 'Voice Training',
}

function loadAlertPrefs(): TimerAlertPrefs {
  const raw = readStorageJson<unknown>(STORAGE_KEYS.timerAlerts, null)
  if (!raw || typeof raw !== 'object') return DEFAULT_ALERT_PREFS
  const obj = raw as Record<string, unknown>
  return {
    chimeEnabled: typeof obj.chimeEnabled === 'boolean' ? obj.chimeEnabled : true,
    notifyEnabled: typeof obj.notifyEnabled === 'boolean' ? obj.notifyEnabled : false,
  }
}

let currentPrefs: TimerAlertPrefs = loadAlertPrefs()
const prefListeners = new Set<() => void>()

function emitPrefs(): void {
  for (const listener of prefListeners) {
    listener()
  }
}

function subscribePrefs(listener: () => void): () => void {
  prefListeners.add(listener)
  return () => {
    prefListeners.delete(listener)
  }
}

function getPrefsSnapshot(): TimerAlertPrefs {
  return currentPrefs
}

export function getTimerAlertPrefs(): TimerAlertPrefs {
  return currentPrefs
}

export function useTimerAlertPrefs(): TimerAlertPrefs {
  return useSyncExternalStore(subscribePrefs, getPrefsSnapshot, getPrefsSnapshot)
}

export function setTimerChimeEnabled(enabled: boolean): void {
  if (currentPrefs.chimeEnabled === enabled) return
  currentPrefs = { ...currentPrefs, chimeEnabled: enabled }
  writeStorageJson(STORAGE_KEYS.timerAlerts, currentPrefs)
  emitPrefs()
}

export function setTimerNotifyEnabled(enabled: boolean): void {
  if (currentPrefs.notifyEnabled === enabled) return
  currentPrefs = { ...currentPrefs, notifyEnabled: enabled }
  writeStorageJson(STORAGE_KEYS.timerAlerts, currentPrefs)
  emitPrefs()
}

export function isNotificationApiSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window
}

export function getNotificationPermissionState(): NotificationPermission | 'unsupported' {
  if (!isNotificationApiSupported()) return 'unsupported'
  return Notification.permission
}

export async function requestTimerNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (!isNotificationApiSupported()) return 'unsupported'
  if (Notification.permission === 'granted') return 'granted'
  if (Notification.permission === 'denied') return 'denied'
  try {
    return await Notification.requestPermission()
  } catch {
    return Notification.permission
  }
}

// Shared Web Audio context unlocked on user timer interaction so scheduled chimes play reliably on mobile.
let sharedChimeCtx: AudioContext | null = null

function getOrCreateChimeContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtx) return null
  if (!sharedChimeCtx || sharedChimeCtx.state === 'closed') {
    try {
      sharedChimeCtx = new AudioCtx()
    } catch {
      return null
    }
  }
  return sharedChimeCtx
}

/**
 * Unlocks Web Audio synchronously inside a user tap (Start / Resume / Test) so
 * mobile browsers permit the gentle completion chime when the countdown finishes later.
 */
export function primeTimerAudio(): void {
  const ctx = getOrCreateChimeContext()
  if (!ctx) return
  try {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }
    const silentBuffer = ctx.createBuffer(1, 1, ctx.sampleRate)
    const src = ctx.createBufferSource()
    const gain = ctx.createGain()
    gain.gain.value = 0
    src.buffer = silentBuffer
    src.connect(gain)
    gain.connect(ctx.destination)
    src.start(0)
  } catch {
    // Ignore autoplay priming errors gracefully.
  }
}

function scheduleChimeNotes(ctx: AudioContext): void {
  const now = ctx.currentTime + 0.015

  // Soft low-pass filter keeps the bell warm and pleasant in both headphones and phone speakers.
  const warmthFilter = ctx.createBiquadFilter()
  warmthFilter.type = 'lowpass'
  warmthFilter.frequency.setValueAtTime(3200, now)
  warmthFilter.Q.setValueAtTime(0.6, now)
  warmthFilter.connect(ctx.destination)

  // Gentle ascending E-major-5th bell triad (E5 -> B5 -> airy E6): brief, calm, non-interrupting.
  const notes: ReadonlyArray<{
    freq: number
    startOffset: number
    duration: number
    peakGain: number
    shimmerGain: number
  }> = [
    { freq: 659.25, startOffset: 0.0, duration: 0.62, peakGain: 0.14, shimmerGain: 0.022 },
    { freq: 987.77, startOffset: 0.13, duration: 0.72, peakGain: 0.125, shimmerGain: 0.018 },
    { freq: 1318.51, startOffset: 0.26, duration: 0.9, peakGain: 0.075, shimmerGain: 0.0 },
  ]

  for (const note of notes) {
    const startAt = now + note.startOffset
    const endAt = startAt + note.duration

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(note.freq, startAt)

    gain.gain.setValueAtTime(0.0001, startAt)
    gain.gain.linearRampToValueAtTime(note.peakGain, startAt + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, endAt)

    osc.connect(gain)
    gain.connect(warmthFilter)
    osc.start(startAt)
    osc.stop(endAt + 0.02)

    if (note.shimmerGain > 0) {
      const shimmerOsc = ctx.createOscillator()
      const shimmerGain = ctx.createGain()
      shimmerOsc.type = 'sine'
      shimmerOsc.frequency.setValueAtTime(note.freq * 2, startAt)

      shimmerGain.gain.setValueAtTime(0.0001, startAt)
      shimmerGain.gain.linearRampToValueAtTime(note.shimmerGain, startAt + 0.01)
      shimmerGain.gain.exponentialRampToValueAtTime(0.0001, startAt + note.duration * 0.65)

      shimmerOsc.connect(shimmerGain)
      shimmerGain.connect(warmthFilter)
      shimmerOsc.start(startAt)
      shimmerOsc.stop(startAt + note.duration * 0.68)
    }
  }
}

/**
 * Plays a single calm, warm glass-bell completion chime (~1.15s total).
 */
export function playTimerChime(): void {
  const ctx = getOrCreateChimeContext()
  if (!ctx) return
  try {
    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          if (ctx.state === 'running') {
            scheduleChimeNotes(ctx)
          }
        })
        .catch(() => {})
      return
    }
    scheduleChimeNotes(ctx)
  } catch {
    // Never break timer completion if audio output is restricted.
  }
}

function showBackgroundNotification(habitId: TimedHabitId, durationMs: number): void {
  if (!isNotificationApiSupported() || Notification.permission !== 'granted') return
  const label = HABIT_LABELS[habitId]
  const title = `${label} timer done`
  const body = `${formatDurationCompact(durationMs)} session complete — tap to save in Hibi.`
  const options: NotificationOptions = {
    body,
    icon: './icons/icon-192.png',
    badge: './icons/icon-192.png',
    tag: `hibi-timer-${habitId}`,
  }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.ready
      .then((reg) => {
        if (typeof reg.showNotification === 'function') {
          return reg.showNotification(title, options)
        }
        return undefined
      })
      .catch(() => {
        try {
          new Notification(title, options)
        } catch {
          // Ignore constructor restrictions on mobile WebViews.
        }
      })
    return
  }

  try {
    new Notification(title, options)
  } catch {
    // Ignore notification failures.
  }
}

// Deduplicated in-app completion event stream for calm non-blocking toast notifications.
const firedCompletionKeys = new Set<string>()
const completionListeners = new Set<(notice: TimerCompletionNotice) => void>()

export function subscribeTimerCompletions(
  listener: (notice: TimerCompletionNotice) => void,
): () => void {
  completionListeners.add(listener)
  return () => {
    completionListeners.delete(listener)
  }
}

/**
 * Fires once per completed countdown session: plays the gentle chime (if enabled),
 * shows a calm non-blocking in-app toast, vibrates softly, and posts an optional
 * OS notification when Hibi is backgrounded.
 */
export function notifyTimerCompleted(
  habitId: TimedHabitId,
  durationMs: number,
  targetEndAt: number,
): boolean {
  const key = `${habitId}:${targetEndAt}`
  if (firedCompletionKeys.has(key)) return false
  firedCompletionKeys.add(key)
  if (firedCompletionKeys.size > 40) {
    const oldest = firedCompletionKeys.values().next().value
    if (oldest) firedCompletionKeys.delete(oldest)
  }

  const prefs = getTimerAlertPrefs()
  if (prefs.chimeEnabled) {
    playTimerChime()
  }

  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate([70, 50, 70])
    } catch {
      // Ignore vibration permission restrictions.
    }
  }

  if (prefs.notifyEnabled && typeof document !== 'undefined' && document.visibilityState !== 'visible') {
    showBackgroundNotification(habitId, durationMs)
  }

  const notice: TimerCompletionNotice = {
    id: key,
    habitId,
    habitLabel: HABIT_LABELS[habitId],
    durationMs,
    completedAt: Date.now(),
  }
  for (const listener of completionListeners) {
    listener(notice)
  }
  return true
}
