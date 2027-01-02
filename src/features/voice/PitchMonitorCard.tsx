import { memo, useCallback, useEffect, useRef, useState } from 'react'
import {
  ChevronDownIcon,
  PauseIcon,
  PlayIcon,
  ResetIcon,
  VoiceIcon,
  VolumeIcon,
} from '../../components/Icons'
import { STORAGE_KEYS, readStorageJson, writeStorageJson } from '../../utils/storage'
import {
  PITCH_PRESETS,
  SpeechPitchTracker,
  detectPitchYin,
  hzToNoteInfo,
  type SessionPitchStats,
} from './pitchDetector'
import {
  ROLLING_CAPTURE_WORKLET_NAME,
  ROLLING_CAPTURE_WORKLET_SOURCE,
  RollingAudioBuffer,
} from './rollingAudioBuffer'

type ReplayWindowSec = 10 | 15

interface PitchPrefs {
  minHz: number
  maxHz: number
  toneHz: number
  replaySec: ReplayWindowSec
}

interface TracePoint {
  hz: number
  fry: boolean
}

const DEFAULT_PITCH_PREFS: PitchPrefs = {
  minHz: 165,
  maxHz: 255,
  toneHz: 200,
  replaySec: 15,
}

const EMPTY_SESSION_STATS: SessionPitchStats = {
  medianHz: null,
  p10Hz: null,
  p25Hz: null,
  p75Hz: null,
  p90Hz: null,
  iqrSemitones: null,
  inTargetPct: null,
  belowTargetPct: null,
  aboveTargetPct: null,
  sampleCount: 0,
  fryCount: 0,
}

const TRACE_MIN_HZ = 60
const TRACE_MAX_HZ = 340
const MAX_TRACE_POINTS = 100
const ANALYSIS_INTERVAL_MS = 32
const WAVEFORM_BARS = 28
const EMPTY_WAVEFORM: readonly number[] = Array.from({ length: WAVEFORM_BARS }, () => 0)

function loadPitchPrefs(): PitchPrefs {
  const raw = readStorageJson<unknown>(STORAGE_KEYS.voicePitchPrefs, null)
  if (!raw || typeof raw !== 'object') return DEFAULT_PITCH_PREFS
  const obj = raw as Record<string, unknown>
  const minHz =
    typeof obj.minHz === 'number' && Number.isFinite(obj.minHz)
      ? Math.max(70, Math.min(300, Math.round(obj.minHz)))
      : DEFAULT_PITCH_PREFS.minHz
  const maxHz =
    typeof obj.maxHz === 'number' && Number.isFinite(obj.maxHz)
      ? Math.max(minHz + 15, Math.min(380, Math.round(obj.maxHz)))
      : Math.max(minHz + 20, DEFAULT_PITCH_PREFS.maxHz)
  const toneHz =
    typeof obj.toneHz === 'number' && Number.isFinite(obj.toneHz)
      ? Math.max(80, Math.min(360, Math.round(obj.toneHz)))
      : Math.round((minHz + maxHz) / 2)
  const replaySec: ReplayWindowSec = obj.replaySec === 10 ? 10 : 15
  return { minHz, maxHz, toneHz, replaySec }
}

function getCssRgb(varName: string, fallback: string): string {
  const val = getComputedStyle(document.documentElement).getPropertyValue(varName).trim()
  return val ? `rgb(${val})` : fallback
}

function getCssRgba(varName: string, alpha: number, fallback: string): string {
  const val = getComputedStyle(document.documentElement).getPropertyValue(varName).trim()
  return val ? `rgb(${val} / ${alpha})` : fallback
}

function formatReplaySec(sec: number): string {
  return sec >= 10 ? `${Math.round(sec)}s` : `${sec.toFixed(1)}s`
}

function describeSpread(semitones: number): string {
  if (semitones < 1.2) return 'Steady'
  if (semitones < 2.2) return 'Calm'
  if (semitones < 4.8) return 'Natural'
  return 'Dynamic'
}

function drawCapsule(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  const r = Math.min(height / 2, width / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + width - r, y)
  ctx.arcTo(x + width, y, x + width, y + r, r)
  ctx.lineTo(x + width, y + height - r)
  ctx.arcTo(x + width, y + height, x + width - r, y + height, r)
  ctx.lineTo(x + r, y + height)
  ctx.arcTo(x, y + height, x, y + height - r, r)
  ctx.lineTo(x, y + r)
  ctx.arcTo(x, y, x + r, y, r)
  ctx.closePath()
}

type MicPermissionState = 'unknown' | 'prompt' | 'granted' | 'denied'

export const PitchMonitorCard = memo(function PitchMonitorCard() {
  const [expanded, setExpanded] = useState(false)
  const [prefs, setPrefs] = useState<PitchPrefs>(loadPitchPrefs)
  const [listening, setListening] = useState(false)
  const [requestingMic, setRequestingMic] = useState(false)
  const [playingTone, setPlayingTone] = useState(false)
  const [micPermission, setMicPermission] = useState<MicPermissionState>('unknown')
  const [micError, setMicError] = useState<{
    title: string
    detail?: string
    needsSettings: boolean
  } | null>(null)
  const [liveHz, setLiveHz] = useState<number | null>(null)
  const [liveFry, setLiveFry] = useState(false)
  const [sessionStats, setSessionStats] = useState<SessionPitchStats>(EMPTY_SESSION_STATS)
  const [showSpread, setShowSpread] = useState(true)

  // Rolling 15-second in-memory speech replay state
  const [bufferedSec, setBufferedSec] = useState(0)
  const [playingReplay, setPlayingReplay] = useState(false)
  const [replayProgress, setReplayProgress] = useState(0)
  const [replayDurationSec, setReplayDurationSec] = useState(0)
  const [replayWaveform, setReplayWaveform] = useState<readonly number[]>(EMPTY_WAVEFORM)

  const cardRef = useRef<HTMLElement | null>(null)
  const isVisibleRef = useRef(true)
  const showSpreadRef = useRef(showSpread)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const spreadCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const captureNodeRef = useRef<AudioNode | null>(null)
  const silentGainRef = useRef<GainNode | null>(null)
  const rafRef = useRef<number | null>(null)
  const trackerRef = useRef<SpeechPitchTracker>(new SpeechPitchTracker())
  const rollingBufferRef = useRef<RollingAudioBuffer>(new RollingAudioBuffer(15))
  const tracePointsRef = useRef<(TracePoint | null)[]>([])
  const prefsRef = useRef(prefs)
  const toneNodesRef = useRef<{
    ctx: AudioContext
    osc: OscillatorNode
    gain: GainNode
    stopTimer: number
  } | null>(null)
  const replayNodesRef = useRef<{
    ctx: AudioContext
    source: AudioBufferSourceNode
    rafId: number | null
  } | null>(null)

  useEffect(() => {
    prefsRef.current = prefs
    writeStorageJson(STORAGE_KEYS.voicePitchPrefs, prefs)
  }, [prefs])

  useEffect(() => {
    showSpreadRef.current = showSpread
  }, [showSpread])

  // Track live microphone permission state so returning from Chrome/Android Settings updates immediately.
  useEffect(() => {
    let active = true
    let permStatus: PermissionStatus | null = null

    const syncPermission = () => {
      if (!navigator.permissions?.query) return
      navigator.permissions
        .query({ name: 'microphone' as PermissionName })
        .then((status) => {
          if (!active) return
          const applyState = () => {
            if (!active) return
            const next = status.state as MicPermissionState
            setMicPermission(next)
            if (next === 'granted') {
              setMicError(null)
            }
          }
          applyState()
          if (permStatus !== status) {
            if (permStatus) permStatus.onchange = null
            permStatus = status
            status.onchange = applyState
          }
        })
        .catch(() => {
          // Some browsers don't support permissions.query for microphone.
        })
    }

    syncPermission()
    const handleWake = () => {
      if (document.visibilityState === 'visible') syncPermission()
    }
    document.addEventListener('visibilitychange', handleWake)
    window.addEventListener('focus', syncPermission)

    return () => {
      active = false
      if (permStatus) permStatus.onchange = null
      document.removeEventListener('visibilitychange', handleWake)
      window.removeEventListener('focus', syncPermission)
    }
  }, [])

  const drawTrace = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const cssWidth = canvas.clientWidth || 320
    const cssHeight = canvas.clientHeight || 88
    if (canvas.width !== Math.round(cssWidth * dpr) || canvas.height !== Math.round(cssHeight * dpr)) {
      canvas.width = Math.round(cssWidth * dpr)
      canvas.height = Math.round(cssHeight * dpr)
    }

    ctx.save()
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, cssWidth, cssHeight)

    const { minHz, maxHz } = prefsRef.current
    const hzToY = (hz: number) => {
      const clamped = Math.max(TRACE_MIN_HZ, Math.min(TRACE_MAX_HZ, hz))
      const ratio = (clamped - TRACE_MIN_HZ) / (TRACE_MAX_HZ - TRACE_MIN_HZ)
      return cssHeight - 8 - ratio * (cssHeight - 16)
    }

    // Target pitch band highlight
    const yTop = hzToY(maxHz)
    const yBottom = hzToY(minHz)
    ctx.fillStyle = getCssRgba('--m3-primary', 0.16, 'rgba(29, 107, 88, 0.16)')
    ctx.fillRect(0, yTop, cssWidth, Math.max(2, yBottom - yTop))

    // Target boundary lines
    ctx.strokeStyle = getCssRgba('--m3-primary', 0.4, 'rgba(29, 107, 88, 0.4)')
    ctx.lineWidth = 1
    ctx.setLineDash([4, 4])
    ctx.beginPath()
    ctx.moveTo(0, yTop)
    ctx.lineTo(cssWidth, yTop)
    ctx.moveTo(0, yBottom)
    ctx.lineTo(cssWidth, yBottom)
    ctx.stroke()
    ctx.setLineDash([])

    // Subtle target Hz edge labels
    ctx.fillStyle = getCssRgba('--m3-on-surface-variant', 0.65, 'rgba(110, 120, 115, 0.65)')
    ctx.font = '600 9px system-ui, -apple-system, sans-serif'
    ctx.fillText(`${maxHz}`, 5, Math.max(10, yTop - 3))
    ctx.fillText(`${minHz}`, 5, Math.min(cssHeight - 3, yBottom + 10))

    const points = tracePointsRef.current
    if (points.length > 0) {
      const primaryColor = getCssRgb('--m3-primary', '#1d6b58')
      const tertiaryColor = getCssRgb('--m3-tertiary', '#945623')
      const fryColor = getCssRgba('--m3-outline', 0.85, 'rgba(130, 140, 135, 0.85)')
      const stepX = cssWidth / Math.max(1, MAX_TRACE_POINTS - 1)
      const startX = cssWidth - (points.length - 1) * stepX

      ctx.lineWidth = 2.4
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'

      // Draw smooth connected line segments across consecutive modal voiced frames
      for (let i = 1; i < points.length; i++) {
        const prev = points[i - 1]
        const curr = points[i]
        if (!prev || !curr) continue
        if (prev.fry || curr.fry) continue
        const x1 = startX + (i - 1) * stepX
        const y1 = hzToY(prev.hz)
        const x2 = startX + i * stepX
        const y2 = hzToY(curr.hz)
        const inBand = curr.hz >= minHz && curr.hz <= maxHz
        ctx.strokeStyle = inBand ? primaryColor : tertiaryColor
        ctx.beginPath()
        ctx.moveTo(x1, y1)
        ctx.lineTo(x2, y2)
        ctx.stroke()
      }

      // Draw crisp endpoint/isolated dots and soft vocal-fry dots
      for (let i = 0; i < points.length; i++) {
        const pt = points[i]
        if (!pt) continue
        const x = startX + i * stepX
        const y = hzToY(pt.hz)
        if (pt.fry) {
          ctx.fillStyle = fryColor
          ctx.beginPath()
          ctx.arc(x, y, 2.2, 0, Math.PI * 2)
          ctx.fill()
        } else {
          const prev = i > 0 ? points[i - 1] : null
          const next = i < points.length - 1 ? points[i + 1] : null
          const isolated = (!prev || prev.fry) && (!next || next.fry)
          if (isolated) {
            const inBand = pt.hz >= minHz && pt.hz <= maxHz
            ctx.fillStyle = inBand ? primaryColor : tertiaryColor
            ctx.beginPath()
            ctx.arc(x, y, 2.3, 0, Math.PI * 2)
            ctx.fill()
          }
        }
      }
    }

    ctx.restore()
  }, [])

  const drawSpread = useCallback(() => {
    const canvas = spreadCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const cssWidth = canvas.clientWidth || 300
    const cssHeight = canvas.clientHeight || 64
    if (canvas.width !== Math.round(cssWidth * dpr) || canvas.height !== Math.round(cssHeight * dpr)) {
      canvas.width = Math.round(cssWidth * dpr)
      canvas.height = Math.round(cssHeight * dpr)
    }

    ctx.save()
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, cssWidth, cssHeight)

    const { minHz, maxHz } = prefsRef.current
    const hzToX = (hz: number) => {
      const clamped = Math.max(TRACE_MIN_HZ, Math.min(TRACE_MAX_HZ, hz))
      return ((clamped - TRACE_MIN_HZ) / (TRACE_MAX_HZ - TRACE_MIN_HZ)) * cssWidth
    }

    const xMin = hzToX(minHz)
    const xMax = hzToX(maxHz)
    const baselineY = 44
    const peakHeight = 34

    // Target band vertical highlight
    ctx.fillStyle = getCssRgba('--m3-primary', 0.13, 'rgba(29, 107, 88, 0.13)')
    ctx.fillRect(xMin, 0, Math.max(2, xMax - xMin), cssHeight)

    // Dashed target boundary lines
    ctx.strokeStyle = getCssRgba('--m3-primary', 0.36, 'rgba(29, 107, 88, 0.36)')
    ctx.lineWidth = 1
    ctx.setLineDash([3, 3])
    ctx.beginPath()
    ctx.moveTo(xMin, 0)
    ctx.lineTo(xMin, cssHeight)
    ctx.moveTo(xMax, 0)
    ctx.lineTo(xMax, cssHeight)
    ctx.stroke()
    ctx.setLineDash([])

    // Baseline divider between density silhouette and box-and-whisker lane
    ctx.strokeStyle = getCssRgba('--m3-outline-variant', 0.45, 'rgba(130, 140, 135, 0.45)')
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(0, baselineY)
    ctx.lineTo(cssWidth, baselineY)
    ctx.stroke()

    // Subtle target Hz boundary edge labels
    ctx.fillStyle = getCssRgba('--m3-on-surface-variant', 0.65, 'rgba(110, 120, 115, 0.65)')
    ctx.font = '600 9px system-ui, -apple-system, sans-serif'
    ctx.fillText(`${minHz}`, Math.max(3, xMin - 20), 10)
    ctx.fillText(`${maxHz}`, Math.min(cssWidth - 22, xMax + 3), 10)

    const stats = trackerRef.current.getStats(minHz, maxHz)
    if (stats.sampleCount >= 4) {
      const bins = 70
      const curve = trackerRef.current.getDensityCurve(TRACE_MIN_HZ, TRACE_MAX_HZ, bins)
      const primaryRgb = getCssRgb('--m3-primary', '#1d6b58')
      const primaryFill = getCssRgba('--m3-primary', 0.32, 'rgba(29, 107, 88, 0.32)')
      const tertiaryStroke = getCssRgba('--m3-tertiary', 0.9, 'rgba(148, 86, 35, 0.9)')
      const tertiaryFill = getCssRgba('--m3-tertiary', 0.3, 'rgba(148, 86, 35, 0.3)')

      const buildCurvePath = (closeToBaseline: boolean) => {
        ctx.beginPath()
        const firstX = (0.5 / bins) * cssWidth
        const firstY = baselineY - curve[0] * peakHeight
        if (closeToBaseline) {
          ctx.moveTo(0, baselineY)
          ctx.lineTo(firstX, firstY)
        } else {
          ctx.moveTo(firstX, firstY)
        }
        for (let i = 1; i < bins; i++) {
          const prevX = ((i - 0.5) / bins) * cssWidth
          const prevY = baselineY - curve[i - 1] * peakHeight
          const currX = ((i + 0.5) / bins) * cssWidth
          const currY = baselineY - curve[i] * peakHeight
          const midX = (prevX + currX) / 2
          const midY = (prevY + currY) / 2
          ctx.quadraticCurveTo(prevX, prevY, midX, midY)
        }
        const lastX = ((bins - 0.5) / bins) * cssWidth
        const lastY = baselineY - curve[bins - 1] * peakHeight
        ctx.lineTo(lastX, lastY)
        if (closeToBaseline) {
          ctx.lineTo(cssWidth, baselineY)
          ctx.closePath()
        }
      }

      // Draw outside-target distribution tails in tertiary color
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, 0, xMin, baselineY + 1)
      ctx.rect(xMax, 0, cssWidth - xMax, baselineY + 1)
      ctx.clip()
      buildCurvePath(true)
      ctx.fillStyle = tertiaryFill
      ctx.fill()
      buildCurvePath(false)
      ctx.strokeStyle = tertiaryStroke
      ctx.lineWidth = 1.6
      ctx.stroke()
      ctx.restore()

      // Draw inside-target distribution body in primary color
      ctx.save()
      ctx.beginPath()
      ctx.rect(xMin, 0, Math.max(0, xMax - xMin), baselineY + 1)
      ctx.clip()
      buildCurvePath(true)
      ctx.fillStyle = primaryFill
      ctx.fill()
      buildCurvePath(false)
      ctx.strokeStyle = primaryRgb
      ctx.lineWidth = 1.8
      ctx.stroke()
      ctx.restore()

      // Median vertical guide rising gently through the distribution peak
      if (stats.medianHz !== null) {
        const xMed = hzToX(stats.medianHz)
        ctx.strokeStyle = getCssRgba('--m3-on-surface', 0.42, 'rgba(220, 230, 225, 0.42)')
        ctx.lineWidth = 1
        ctx.setLineDash([2, 2])
        ctx.beginPath()
        ctx.moveTo(xMed, 8)
        ctx.lineTo(xMed, baselineY)
        ctx.stroke()
        ctx.setLineDash([])
      }

      // Box-and-whisker lane (P10-P90 whisker, P25-P75 IQR capsule, P50 median tick)
      const boxCenterY = 54
      if (stats.p10Hz !== null && stats.p90Hz !== null) {
        const x10 = hzToX(stats.p10Hz)
        const x90 = hzToX(stats.p90Hz)
        ctx.strokeStyle = getCssRgba('--m3-on-surface-variant', 0.65, 'rgba(160, 175, 170, 0.65)')
        ctx.lineWidth = 1.5
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(x10, boxCenterY)
        ctx.lineTo(x90, boxCenterY)
        ctx.moveTo(x10, boxCenterY - 3)
        ctx.lineTo(x10, boxCenterY + 3)
        ctx.moveTo(x90, boxCenterY - 3)
        ctx.lineTo(x90, boxCenterY + 3)
        ctx.stroke()
      }

      if (stats.p25Hz !== null && stats.p75Hz !== null) {
        const rawX25 = hzToX(stats.p25Hz)
        const rawX75 = hzToX(stats.p75Hz)
        const boxW = Math.max(7, rawX75 - rawX25)
        const boxX = rawX75 - rawX25 < 7 ? (rawX25 + rawX75) / 2 - boxW / 2 : rawX25
        const boxH = 9
        const midHz = (stats.p25Hz + stats.p75Hz) / 2
        const iqrInBand = midHz >= minHz && midHz <= maxHz

        drawCapsule(ctx, boxX, boxCenterY - boxH / 2, boxW, boxH)
        ctx.fillStyle = iqrInBand ? primaryRgb : tertiaryStroke
        ctx.fill()
      }

      if (stats.medianHz !== null) {
        const xMed = hzToX(stats.medianHz)
        ctx.strokeStyle = getCssRgb('--m3-surface-lowest', '#0a0e0c')
        ctx.lineWidth = 2.4
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(xMed, boxCenterY - 3.5)
        ctx.lineTo(xMed, boxCenterY + 3.5)
        ctx.stroke()
      }
    }

    ctx.restore()
  }, [])

  // Redraw trace & spread canvases whenever expanded, spread visibility, range prefs, or theme palette changes
  useEffect(() => {
    if (!expanded) return
    drawTrace()
    if (showSpread) {
      drawSpread()
    }
    if (typeof MutationObserver === 'undefined') return
    const observer = new MutationObserver(() => {
      drawTrace()
      if (showSpreadRef.current) drawSpread()
    })
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-palette'],
    })
    return () => observer.disconnect()
  }, [expanded, showSpread, prefs.minHz, prefs.maxHz, drawTrace, drawSpread])

  const syncTrackerStats = useCallback(() => {
    setSessionStats(trackerRef.current.getStats(prefsRef.current.minHz, prefsRef.current.maxHz))
  }, [])

  const syncReplayPreview = useCallback((windowSec?: ReplayWindowSec) => {
    const win = windowSec ?? prefsRef.current.replaySec
    const buf = rollingBufferRef.current
    const dur = Math.min(win, buf.getDurationSeconds())
    setBufferedSec(dur)
    setReplayWaveform(dur > 0.1 ? buf.getWaveformPreview(win, WAVEFORM_BARS) : EMPTY_WAVEFORM)
  }, [])

  // Pause redundant canvas & React repaints while scrolled offscreen (e.g. reading passages below)
  // so Android Chrome's GPU tile compositor stays smooth while pitch & replay still capture at 100%.
  useEffect(() => {
    const el = cardRef.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      isVisibleRef.current = true
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? true
        const wasHidden = !isVisibleRef.current
        isVisibleRef.current = visible
        if (visible && wasHidden) {
          drawTrace()
          if (showSpreadRef.current) drawSpread()
          syncTrackerStats()
          syncReplayPreview()
        }
      },
      { rootMargin: '80px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [drawSpread, drawTrace, syncReplayPreview, syncTrackerStats])

  const stopReplay = useCallback(() => {
    const active = replayNodesRef.current
    if (!active) return
    replayNodesRef.current = null
    if (active.rafId !== null) {
      window.cancelAnimationFrame(active.rafId)
    }
    try {
      active.source.onended = null
      active.source.stop()
      active.source.disconnect()
    } catch {
      // Ignore already-ended playback teardown.
    }
    active.ctx.close().catch(() => {})
    setPlayingReplay(false)
    setReplayProgress(0)
  }, [])

  const stopListening = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (captureNodeRef.current) {
      const node = captureNodeRef.current
      captureNodeRef.current = null
      if ('port' in node && node.port && typeof (node.port as MessagePort).onmessage !== 'undefined') {
        ;(node.port as MessagePort).onmessage = null
      }
      if ('onaudioprocess' in node) {
        ;(node as ScriptProcessorNode).onaudioprocess = null
      }
      try {
        node.disconnect()
      } catch {
        // Ignore disconnect race.
      }
    }
    if (silentGainRef.current) {
      try {
        silentGainRef.current.disconnect()
      } catch {
        // Ignore disconnect race.
      }
      silentGainRef.current = null
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop()
      }
      streamRef.current = null
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {})
      audioCtxRef.current = null
    }
    trackerRef.current.resetPhrase()
    setListening(false)
    setLiveHz(null)
    setLiveFry(false)
    syncTrackerStats()
    syncReplayPreview()
    drawTrace()
    if (showSpreadRef.current) drawSpread()
  }, [drawSpread, drawTrace, syncReplayPreview, syncTrackerStats])

  const stopTone = useCallback(() => {
    const active = toneNodesRef.current
    if (!active) return
    toneNodesRef.current = null
    window.clearTimeout(active.stopTimer)
    try {
      const now = active.ctx.currentTime
      active.gain.gain.cancelScheduledValues(now)
      active.gain.gain.setValueAtTime(active.gain.gain.value, now)
      active.gain.gain.linearRampToValueAtTime(0.0001, now + 0.06)
      window.setTimeout(() => {
        try {
          active.osc.stop()
          active.ctx.close().catch(() => {})
        } catch {
          // Ignore teardown race.
        }
      }, 90)
    } catch {
      active.ctx.close().catch(() => {})
    }
    setPlayingTone(false)
  }, [])

  // Always clean up mic, tone, replay, and RAM audio buffer when leaving the Voice tab.
  useEffect(() => {
    const buffer = rollingBufferRef.current
    return () => {
      stopListening()
      stopTone()
      stopReplay()
      buffer.clear()
    }
  }, [stopListening, stopTone, stopReplay])

  const attachRollingCapture = useCallback(
    async (ctx: AudioContext, source: MediaStreamAudioSourceNode) => {
      rollingBufferRef.current.configure(ctx.sampleRate)
      const silentGain = ctx.createGain()
      silentGain.gain.value = 0
      silentGain.connect(ctx.destination)
      silentGainRef.current = silentGain

      let attachedWorklet = false
      if (ctx.audioWorklet && typeof AudioWorkletNode !== 'undefined') {
        try {
          const blob = new Blob([ROLLING_CAPTURE_WORKLET_SOURCE], {
            type: 'application/javascript',
          })
          const blobUrl = URL.createObjectURL(blob)
          try {
            await ctx.audioWorklet.addModule(blobUrl)
          } finally {
            URL.revokeObjectURL(blobUrl)
          }
          if (audioCtxRef.current !== ctx) return
          const workletNode = new AudioWorkletNode(ctx, ROLLING_CAPTURE_WORKLET_NAME, {
            numberOfInputs: 1,
            numberOfOutputs: 1,
            channelCount: 1,
          })
          workletNode.port.onmessage = (event: MessageEvent<Float32Array>) => {
            if (event.data instanceof Float32Array) {
              rollingBufferRef.current.write(event.data)
            }
          }
          source.connect(workletNode)
          workletNode.connect(silentGain)
          captureNodeRef.current = workletNode
          attachedWorklet = true
        } catch {
          attachedWorklet = false
        }
      }

      if (!attachedWorklet && audioCtxRef.current === ctx && typeof ctx.createScriptProcessor === 'function') {
        try {
          const legacyProc = ctx.createScriptProcessor(2048, 1, 1)
          legacyProc.onaudioprocess = (event) => {
            const input = event.inputBuffer.getChannelData(0)
            if (input && input.length > 0) {
              rollingBufferRef.current.write(input)
            }
          }
          source.connect(legacyProc)
          legacyProc.connect(silentGain)
          captureNodeRef.current = legacyProc
        } catch {
          // Capture unavailable in this browser; live pitch monitor still works normally.
        }
      }
    },
    [],
  )

  const startListening = useCallback(async () => {
    setMicError(null)
    stopReplay()
    if (!window.isSecureContext) {
      setMicError({
        title: 'Microphone requires a secure HTTPS page.',
        detail: 'Open Hibi over HTTPS (depperboi.github.io/hibi-habits) to use the mic.',
        needsSettings: false,
      })
      return
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicError({
        title: 'Microphone access is not available in this browser.',
        detail: 'Try opening Hibi in Google Chrome on Android.',
        needsSettings: false,
      })
      return
    }

    setRequestingMic(true)

    // Create AudioContext synchronously inside the tap gesture so Android Chrome allows audio immediately after permission.
    let ctx: AudioContext | null = null
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      ctx = new AudioCtx()
    } catch {
      ctx = null
    }

    try {
      // Request simplest possible audio constraint so Android Chrome reliably triggers the native permission prompt.
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      setMicPermission('granted')

      // Disable phone-call DSP after grant so word onsets and harmonics stay clean for speech pitch tracking.
      const audioTrack = stream.getAudioTracks()[0]
      if (audioTrack?.applyConstraints) {
        audioTrack
          .applyConstraints({
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          })
          .catch(() => {})
      }

      if (!ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
        ctx = new AudioCtx()
      }
      if (ctx.state === 'suspended') {
        await ctx.resume()
      }

      // Speech bandpass chain: strips sub-60Hz rumble/50Hz hum and >950Hz sibilance/consonant hiss before YIN.
      const source = ctx.createMediaStreamSource(stream)
      const highpass = ctx.createBiquadFilter()
      highpass.type = 'highpass'
      highpass.frequency.value = 60
      highpass.Q.value = 0.7

      const lowpass = ctx.createBiquadFilter()
      lowpass.type = 'lowpass'
      lowpass.frequency.value = 950
      lowpass.Q.value = 0.7

      const analyser = ctx.createAnalyser()
      analyser.fftSize = 2048

      source.connect(highpass)
      highpass.connect(lowpass)
      lowpass.connect(analyser)

      streamRef.current = stream
      audioCtxRef.current = ctx
      setListening(true)
      setRequestingMic(false)

      // Capture full-bandwidth raw voice (pre-bandpass) into the rolling 15s RAM buffer for instant replay.
      void attachRollingCapture(ctx, source)

      const buffer = new Float32Array(analyser.fftSize)
      let lastAnalysisAt = 0
      let lastUiUpdate = 0
      let lastTracePush = 0
      let lastReplayUiUpdate = 0
      let lastSpreadDraw = 0

      const tick = (timestamp: number) => {
        if (!audioCtxRef.current) return
        if (timestamp - lastAnalysisAt < ANALYSIS_INTERVAL_MS) {
          rafRef.current = window.requestAnimationFrame(tick)
          return
        }
        lastAnalysisAt = timestamp

        analyser.getFloatTimeDomainData(buffer)
        const tracker = trackerRef.current
        const reading = detectPitchYin(buffer, ctx!.sampleRate, {
          minHz: 60,
          maxHz: 420,
          prevHz: tracker.getLastStableHz(),
        })
        const frame = tracker.push(reading, timestamp, prefsRef.current.minHz)

        const isVisible = isVisibleRef.current

        if (frame.hz !== null) {
          if (timestamp - lastTracePush >= 65) {
            lastTracePush = timestamp
            tracePointsRef.current.push({ hz: frame.hz, fry: frame.isVocalFry })
            if (tracePointsRef.current.length > MAX_TRACE_POINTS) {
              tracePointsRef.current.shift()
            }
            if (isVisible) drawTrace()
          }

          if (isVisible && timestamp - lastUiUpdate >= 85) {
            lastUiUpdate = timestamp
            setLiveHz(frame.hz)
            setLiveFry(frame.isVocalFry)
            syncTrackerStats()
          }

          if (isVisible && showSpreadRef.current && timestamp - lastSpreadDraw >= 320) {
            lastSpreadDraw = timestamp
            drawSpread()
          }
        } else {
          if (timestamp - lastTracePush >= 65) {
            lastTracePush = timestamp
            tracePointsRef.current.push(null)
            if (tracePointsRef.current.length > MAX_TRACE_POINTS) {
              tracePointsRef.current.shift()
            }
            if (isVisible) drawTrace()
          }
          if (isVisible && timestamp - lastUiUpdate >= 220) {
            lastUiUpdate = timestamp
            setLiveHz(null)
            setLiveFry(false)
          }
        }

        if (isVisible && timestamp - lastReplayUiUpdate >= 260) {
          lastReplayUiUpdate = timestamp
          syncReplayPreview()
        }

        rafRef.current = window.requestAnimationFrame(tick)
      }

      rafRef.current = window.requestAnimationFrame(tick)
    } catch (err) {
      if (ctx && ctx !== audioCtxRef.current) {
        ctx.close().catch(() => {})
      }
      stopListening()
      setRequestingMic(false)

      const errName = err instanceof DOMException ? err.name : ''
      const errMsg = err instanceof Error ? err.message : ''
      const lowerMsg = errMsg.toLowerCase()

      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setMicPermission('denied')
        if (lowerMsg.includes('system')) {
          setMicError({
            title: 'Android blocked microphone access for Chrome.',
            detail:
              'Enable Microphone in Android Settings → Apps → Chrome → Permissions → Microphone, then return and tap Retry.',
            needsSettings: true,
          })
        } else if (lowerMsg.includes('dismiss')) {
          setMicError({
            title: 'Permission popup was dismissed.',
            detail: 'Tap "Allow & Start Mic" again and choose "Allow" when prompted.',
            needsSettings: false,
          })
        } else {
          setMicError({
            title: 'Microphone permission is blocked without a popup.',
            detail:
              'Android PWAs sometimes hide the first mic popup or inherit a blocked Chrome/Android setting. Follow the 2 steps below to unlock it.',
            needsSettings: true,
          })
        }
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        setMicError({
          title: 'No microphone was found on this device.',
          needsSettings: false,
        })
      } else if (errName === 'NotReadableError' || errName === 'AbortError') {
        setMicError({
          title: 'Microphone is busy in another app.',
          detail: 'Close any call or audio recorder using the mic, then try again.',
          needsSettings: false,
        })
      } else {
        setMicError({
          title: 'Could not start microphone pitch monitor.',
          detail: errMsg || undefined,
          needsSettings: true,
        })
      }
    }
  }, [
    attachRollingCapture,
    drawSpread,
    drawTrace,
    stopListening,
    stopReplay,
    syncReplayPreview,
    syncTrackerStats,
  ])

  const startReplay = useCallback(
    (startRatio = 0) => {
      stopTone()
      stopReplay()
      // Release live mic stream synchronously before playback so Android routes audio cleanly to the main speaker with zero feedback.
      if (streamRef.current || audioCtxRef.current) {
        stopListening()
      }

      const clip = rollingBufferRef.current.extractRecent(prefsRef.current.replaySec, WAVEFORM_BARS)
      if (!clip) return

      setReplayWaveform(clip.waveform)
      setBufferedSec(clip.durationSec)
      setReplayDurationSec(clip.durationSec)

      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
        const ctx = new AudioCtx()
        const audioBuffer = ctx.createBuffer(1, clip.samples.length, clip.sampleRate)
        audioBuffer.getChannelData(0).set(clip.samples)

        const source = ctx.createBufferSource()
        source.buffer = audioBuffer
        source.connect(ctx.destination)

        const clampedRatio = Math.max(0, Math.min(0.98, startRatio))
        const offsetSec = clampedRatio * clip.durationSec
        const startedAtCtx = ctx.currentTime - offsetSec

        const nodeEntry: {
          ctx: AudioContext
          source: AudioBufferSourceNode
          rafId: number | null
        } = { ctx, source, rafId: null }
        replayNodesRef.current = nodeEntry

        source.onended = () => {
          if (replayNodesRef.current !== nodeEntry) return
          if (nodeEntry.rafId !== null) {
            window.cancelAnimationFrame(nodeEntry.rafId)
          }
          replayNodesRef.current = null
          ctx.close().catch(() => {})
          setPlayingReplay(false)
          setReplayProgress(0)
        }

        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {})
        }
        source.start(0, offsetSec)
        setPlayingReplay(true)
        setReplayProgress(clampedRatio)

        const animateProgress = () => {
          if (replayNodesRef.current !== nodeEntry) return
          const elapsed = Math.max(0, Math.min(clip.durationSec, ctx.currentTime - startedAtCtx))
          const ratio = clip.durationSec > 0 ? elapsed / clip.durationSec : 0
          setReplayProgress(ratio)
          if (ratio < 1) {
            nodeEntry.rafId = window.requestAnimationFrame(animateProgress)
          }
        }
        nodeEntry.rafId = window.requestAnimationFrame(animateProgress)
      } catch {
        stopReplay()
        setMicError({
          title: 'Could not play back buffered speech in this browser.',
          needsSettings: false,
        })
      }
    },
    [stopListening, stopReplay, stopTone],
  )

  const handleToggleReplay = useCallback(() => {
    if (playingReplay) {
      stopReplay()
      return
    }
    startReplay(0)
  }, [playingReplay, startReplay, stopReplay])

  const handleSelectReplayWindow = useCallback(
    (sec: ReplayWindowSec) => {
      if (prefsRef.current.replaySec === sec) return
      stopReplay()
      setPrefs((prev) => ({ ...prev, replaySec: sec }))
      syncReplayPreview(sec)
    },
    [stopReplay, syncReplayPreview],
  )

  const handleToggleTone = useCallback(() => {
    if (playingTone) {
      stopTone()
      return
    }
    stopReplay()
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      const ctx = new AudioCtx()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(prefsRef.current.toneHz, ctx.currentTime)
      gain.gain.setValueAtTime(0.0001, ctx.currentTime)
      gain.gain.linearRampToValueAtTime(0.14, ctx.currentTime + 0.08)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      setPlayingTone(true)

      const stopTimer = window.setTimeout(() => {
        stopTone()
      }, 2600)

      toneNodesRef.current = { ctx, osc, gain, stopTimer }
    } catch {
      setMicError({
        title: 'Could not play reference tone in this browser.',
        needsSettings: false,
      })
    }
  }, [playingTone, stopReplay, stopTone])

  const handleResetSessionStats = () => {
    stopReplay()
    rollingBufferRef.current.clear()
    trackerRef.current.reset()
    tracePointsRef.current = []
    setSessionStats(EMPTY_SESSION_STATS)
    setLiveFry(false)
    setBufferedSec(0)
    setReplayDurationSec(0)
    setReplayWaveform(EMPTY_WAVEFORM)
    drawTrace()
    if (showSpreadRef.current) drawSpread()
  }

  const updateRange = (minHz: number, maxHz: number, toneHz?: number) => {
    const safeMin = Math.max(70, Math.min(280, Math.round(minHz)))
    const safeMax = Math.max(safeMin + 20, Math.min(360, Math.round(maxHz)))
    const safeTone =
      toneHz !== undefined
        ? Math.max(80, Math.min(340, Math.round(toneHz)))
        : Math.round((safeMin + safeMax) / 2)
    setPrefs((prev) => ({ ...prev, minHz: safeMin, maxHz: safeMax, toneHz: safeTone }))
    setSessionStats(trackerRef.current.getStats(safeMin, safeMax))
  }

  const noteInfo = liveHz !== null ? hzToNoteInfo(liveHz) : null
  const zoneStatus =
    liveHz === null
      ? 'idle'
      : liveFry
        ? 'fry'
        : liveHz < prefs.minHz
          ? 'low'
          : liveHz > prefs.maxHz
            ? 'high'
            : 'in'

  const gaugeRatio =
    liveHz === null
      ? null
      : Math.max(0, Math.min(1, (liveHz - TRACE_MIN_HZ) / (TRACE_MAX_HZ - TRACE_MIN_HZ)))
  const bandLeftPct =
    ((Math.max(TRACE_MIN_HZ, prefs.minHz) - TRACE_MIN_HZ) / (TRACE_MAX_HZ - TRACE_MIN_HZ)) * 100
  const bandWidthPct =
    ((Math.min(TRACE_MAX_HZ, prefs.maxHz) - Math.max(TRACE_MIN_HZ, prefs.minHz)) /
      (TRACE_MAX_HZ - TRACE_MIN_HZ)) *
    100

  return (
    <section
      ref={cardRef}
      aria-label="Offline live pitch monitor"
      className="rounded-m3-lg border border-outline-variant/45 bg-surface-low"
    >
      <button
        id="voice-pitch-expand-toggle"
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className={`flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left active:bg-surface-container ${
          expanded ? 'rounded-t-m3-lg' : 'rounded-m3-lg'
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
              listening
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container text-primary'
            }`}
          >
            <VoiceIcon size={18} filled={listening} />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-sm font-semibold text-on-surface">
                Live Pitch Monitor
              </p>
              {listening && (
                <span className="shrink-0 rounded-full bg-primary-container px-2 py-0.5 text-[10px] font-semibold text-on-primary-container">
                  Live
                </span>
              )}
            </div>
            <p className="truncate text-xs text-on-surface-variant tabular-nums">
              {listening && liveHz !== null
                ? `${liveHz} Hz (${noteInfo?.note ?? ''}) · Target ${prefs.minHz}–${prefs.maxHz} Hz`
                : `Target ${prefs.minHz}–${prefs.maxHz} Hz · 100% local, never saved`}
            </p>
          </div>
        </div>
        <ChevronDownIcon
          size={20}
          className={`shrink-0 text-on-surface-variant ${expanded ? 'rotate-180' : ''}`}
        />
      </button>

      {expanded && (
        <div className="space-y-3.5 border-t border-outline-variant/40 p-4">
          {micPermission === 'prompt' && !micError && !listening && (
            <div className="flex items-center justify-between gap-2.5 rounded-m3-md bg-primary-container/60 px-3 py-2.5 text-xs text-on-primary-container">
              <span>
                Tap <strong>Allow &amp; Start Mic</strong> below to trigger Android&apos;s
                microphone permission popup.
              </span>
            </div>
          )}

          {(micError || micPermission === 'denied') && !listening && (
            <div
              role="alert"
              className="space-y-2.5 rounded-m3-md border border-error/35 bg-error-container/85 p-3 text-xs text-on-error-container"
            >
              <div>
                <p className="font-semibold">
                  {micError?.title ?? 'Microphone permission is currently blocked.'}
                </p>
                <p className="mt-1 leading-relaxed opacity-90">
                  {micError?.detail ??
                    'Chrome/Android will not show the mic popup again until Microphone is allowed in settings.'}
                </p>
              </div>

              {(micError?.needsSettings ?? true) && (
                <ol className="list-decimal space-y-1 pl-4 text-[11px] leading-relaxed opacity-95">
                  <li>
                    Check <strong>Android Settings → Apps → Chrome → Permissions → Microphone</strong>{' '}
                    and set it to <strong>Allow while using the app</strong>.
                  </li>
                  <li>
                    Or open Hibi in <strong>Chrome</strong>, tap the settings icon next to the
                    address bar → <strong>Permissions → Microphone → Allow</strong>, then return
                    here.
                  </li>
                </ol>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <button
                  id="voice-pitch-retry-btn"
                  type="button"
                  disabled={requestingMic}
                  onClick={startListening}
                  className="inline-flex h-8 items-center rounded-full bg-error px-3 text-[11px] font-semibold text-on-error active:opacity-90 disabled:opacity-50"
                >
                  {requestingMic ? 'Requesting...' : 'Request Mic Again'}
                </button>
                <a
                  href={typeof window !== 'undefined' ? window.location.href : './'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center rounded-full bg-surface-lowest px-3 text-[11px] font-semibold text-on-surface active:bg-surface-high"
                >
                  Open in Chrome
                </a>
              </div>
            </div>
          )}

          {/* Live Hz & Note Readout */}
          <div className="rounded-m3-md border border-outline-variant/40 bg-surface-lowest p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <span
                  id="voice-pitch-hz"
                  className="text-3xl font-semibold tracking-tight text-on-surface tabular-nums"
                >
                  {liveHz !== null ? `${liveHz}` : '---'}
                </span>
                <span className="text-xs font-semibold text-on-surface-variant">Hz</span>
                {noteInfo && (
                  <span className="rounded-full bg-secondary-container px-2 py-0.5 text-xs font-semibold text-on-secondary-container tabular-nums">
                    {noteInfo.note}
                  </span>
                )}
              </div>

              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  zoneStatus === 'in'
                    ? 'bg-primary-container text-on-primary-container'
                    : zoneStatus === 'fry'
                      ? 'bg-surface-high text-on-surface-variant'
                      : zoneStatus === 'low' || zoneStatus === 'high'
                        ? 'bg-tertiary-container text-on-tertiary-container'
                        : 'bg-surface-container text-on-surface-variant'
                }`}
              >
                {zoneStatus === 'in'
                  ? 'In target ✓'
                  : zoneStatus === 'fry'
                    ? 'Vocal fry · add airflow'
                    : zoneStatus === 'low'
                      ? 'Below target ↓'
                      : zoneStatus === 'high'
                        ? 'Above target ↑'
                        : listening
                          ? 'Speak naturally...'
                          : 'Mic off'}
              </span>
            </div>

            {/* Linear Pitch Gauge */}
            <div className="mt-3">
              <div className="relative h-3 w-full overflow-hidden rounded-full bg-surface-container">
                <div
                  className="absolute inset-y-0 rounded-full bg-primary/30"
                  style={{
                    left: `${bandLeftPct}%`,
                    width: `${Math.max(4, bandWidthPct)}%`,
                  }}
                />
                {gaugeRatio !== null && (
                  <div
                    className={`absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface-lowest ${
                      zoneStatus === 'in'
                        ? 'bg-primary'
                        : zoneStatus === 'fry'
                          ? 'bg-outline'
                          : 'bg-tertiary'
                    }`}
                    style={{ left: `${gaugeRatio * 100}%` }}
                  />
                )}
              </div>
              <div className="mt-1 flex justify-between text-[10px] font-medium text-on-surface-variant tabular-nums">
                <span>{TRACE_MIN_HZ} Hz</span>
                <span className="text-primary font-semibold">
                  Target: {prefs.minHz}–{prefs.maxHz} Hz
                </span>
                <span>{TRACE_MAX_HZ} Hz</span>
              </div>
            </div>

            {/* Rolling Pitch Sparkline Canvas (isolated on its own fixed-size GPU layer) */}
            <div
              className="mt-3 h-[84px] overflow-hidden rounded-m3-sm border border-outline-variant/35 bg-surface-low"
              style={{ contain: 'strict' }}
            >
              <canvas
                ref={canvasRef}
                className="block h-full w-full"
                style={{ transform: 'translateZ(0)' }}
                aria-label="Live pitch trace graph"
              />
            </div>

            {/* Full-Session Pitch Stats */}
            <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-on-surface-variant">
              <div className="flex items-center gap-3 tabular-nums">
                <span>
                  Median:{' '}
                  <strong className="text-on-surface">
                    {sessionStats.medianHz !== null ? `${sessionStats.medianHz} Hz` : '—'}
                  </strong>
                </span>
                <span>
                  In target:{' '}
                  <strong className="text-primary">
                    {sessionStats.inTargetPct !== null ? `${sessionStats.inTargetPct}%` : '—'}
                  </strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  id="voice-pitch-spread-toggle"
                  type="button"
                  aria-pressed={showSpread}
                  onClick={() => setShowSpread((prev) => !prev)}
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold active:bg-surface-high ${
                    showSpread
                      ? 'bg-secondary-container text-on-secondary-container'
                      : 'bg-surface-container text-on-surface-variant'
                  }`}
                >
                  Spread
                </button>
                {(sessionStats.sampleCount + sessionStats.fryCount > 0 || bufferedSec >= 0.4) && (
                  <button
                    type="button"
                    onClick={handleResetSessionStats}
                    className="inline-flex items-center gap-1 rounded-full bg-surface-container px-2 py-0.5 text-[11px] font-semibold text-on-surface-variant active:bg-surface-high"
                  >
                    <ResetIcon size={12} />
                    <span>Clear</span>
                  </button>
                )}
              </div>
            </div>

            {/* Session Pitch Spread: Middle 50% (25th-75th), Density Silhouette & 10th-90th Whisker */}
            {showSpread && (
              <div className="mt-3 space-y-2 border-t border-outline-variant/35 pt-2.5">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
                    <span className="text-[11px] font-medium text-on-surface-variant">
                      Middle 50%:
                    </span>
                    <strong
                      id="voice-pitch-iqr"
                      className="text-xs font-semibold text-on-surface"
                    >
                      {sessionStats.p25Hz !== null && sessionStats.p75Hz !== null
                        ? `${sessionStats.p25Hz}–${sessionStats.p75Hz} Hz`
                        : '—'}
                    </strong>
                    {sessionStats.sampleCount >= 16 && sessionStats.iqrSemitones !== null && (
                      <span className="rounded-full bg-surface-container px-2 py-0.5 text-[10px] font-semibold text-on-surface-variant">
                        {sessionStats.iqrSemitones.toFixed(1)} st ·{' '}
                        {describeSpread(sessionStats.iqrSemitones)}
                      </span>
                    )}
                  </div>

                  {sessionStats.sampleCount >= 4 &&
                    ((sessionStats.belowTargetPct ?? 0) > 0 ||
                      (sessionStats.aboveTargetPct ?? 0) > 0) && (
                      <div className="flex items-center gap-2 text-[10px] font-semibold text-tertiary tabular-nums">
                        {(sessionStats.belowTargetPct ?? 0) > 0 && (
                          <span>↓ {sessionStats.belowTargetPct}%</span>
                        )}
                        {(sessionStats.aboveTargetPct ?? 0) > 0 && (
                          <span>↑ {sessionStats.aboveTargetPct}%</span>
                        )}
                      </div>
                    )}
                </div>

                <div
                  className="relative h-[64px] overflow-hidden rounded-m3-sm border border-outline-variant/35 bg-surface-low"
                  style={{ contain: 'strict' }}
                >
                  <canvas
                    ref={spreadCanvasRef}
                    className="block h-full w-full"
                    style={{ transform: 'translateZ(0)' }}
                    aria-label="Session pitch distribution and 25th to 75th percentile spread"
                  />
                  {sessionStats.sampleCount < 4 && (
                    <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[11px] text-on-surface-variant/75">
                      Speak to map your middle 50% spread
                    </span>
                  )}
                </div>

                {sessionStats.sampleCount >= 4 &&
                  sessionStats.p25Hz !== null &&
                  sessionStats.p75Hz !== null && (
                    <div className="flex items-center justify-between gap-2 text-[10px] font-medium text-on-surface-variant tabular-nums">
                      <span>25th: {sessionStats.p25Hz} Hz</span>
                      {sessionStats.p10Hz !== null && sessionStats.p90Hz !== null && (
                        <span>
                          80% core: {sessionStats.p10Hz}–{sessionStats.p90Hz} Hz
                        </span>
                      )}
                      <span>75th: {sessionStats.p75Hz} Hz</span>
                    </div>
                  )}
              </div>
            )}
          </div>

          {/* Primary Controls: Start/Stop Mic & Reference Pitch Tone */}
          <div className="grid grid-cols-2 gap-2">
            <button
              id="voice-pitch-mic-btn"
              type="button"
              disabled={requestingMic}
              onClick={listening ? stopListening : startListening}
              className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold active:opacity-90 disabled:opacity-60 ${
                listening
                  ? 'bg-tertiary-container text-on-tertiary-container'
                  : 'bg-primary text-on-primary'
              }`}
            >
              <VoiceIcon size={16} filled={listening} />
              <span>
                {listening
                  ? 'Stop Mic'
                  : requestingMic
                    ? 'Requesting...'
                    : micPermission === 'prompt'
                      ? 'Allow & Start Mic'
                      : 'Start Mic'}
              </span>
            </button>

            <button
              id="voice-pitch-tone-btn"
              type="button"
              onClick={handleToggleTone}
              className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold active:opacity-90 ${
                playingTone
                  ? 'bg-primary-container text-on-primary-container'
                  : 'bg-secondary-container text-on-secondary-container'
              }`}
            >
              <VolumeIcon size={16} />
              <span className="tabular-nums">
                {playingTone ? 'Stop Tone' : `Tone ${prefs.toneHz} Hz`}
              </span>
            </button>
          </div>

          {/* Instant Rolling Speech Replay (10s / 15s, RAM-only) */}
          {(() => {
            const canReplay = bufferedSec >= 0.4
            const activeDur = playingReplay && replayDurationSec > 0 ? replayDurationSec : bufferedSec
            return (
              <div className="space-y-2 rounded-m3-md border border-outline-variant/40 bg-surface-lowest p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-on-surface">Instant Speech Replay</p>
                    <p className="truncate text-[11px] text-on-surface-variant tabular-nums">
                      {playingReplay
                        ? `Playing ${formatReplaySec(replayProgress * activeDur)} / ${formatReplaySec(activeDur)}`
                        : canReplay
                          ? `Last ${formatReplaySec(bufferedSec)} ready · tap waveform to seek`
                          : listening
                            ? `Buffering last ${prefs.replaySec}s in memory...`
                            : `Start mic to buffer last ${prefs.replaySec}s · never saved`}
                    </p>
                  </div>

                  <div
                    role="group"
                    aria-label="Replay duration window"
                    className="inline-flex shrink-0 rounded-full bg-surface-container p-0.5"
                  >
                    {([10, 15] as const).map((sec) => {
                      const selected = prefs.replaySec === sec
                      return (
                        <button
                          key={sec}
                          id={`voice-replay-window-${sec}s`}
                          type="button"
                          onClick={() => handleSelectReplayWindow(sec)}
                          aria-pressed={selected}
                          className={`h-6 rounded-full px-2.5 text-[11px] font-semibold tabular-nums ${
                            selected
                              ? 'bg-primary text-on-primary'
                              : 'text-on-surface-variant active:text-on-surface'
                          }`}
                        >
                          {sec}s
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    id="voice-pitch-replay-btn"
                    type="button"
                    disabled={!canReplay}
                    onClick={handleToggleReplay}
                    className={`inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full px-3.5 text-xs font-semibold active:opacity-90 disabled:opacity-45 ${
                      playingReplay
                        ? 'bg-tertiary-container text-on-tertiary-container'
                        : 'bg-primary-container text-on-primary-container'
                    }`}
                  >
                    {playingReplay ? <PauseIcon size={14} /> : <PlayIcon size={14} />}
                    <span>{playingReplay ? 'Stop' : 'Replay'}</span>
                  </button>

                  <button
                    id="voice-pitch-replay-scrubber"
                    type="button"
                    disabled={!canReplay}
                    onClick={(event) => {
                      const rect = event.currentTarget.getBoundingClientRect()
                      if (rect.width <= 0) return
                      const ratio = Math.max(
                        0,
                        Math.min(0.95, (event.clientX - rect.left) / rect.width),
                      )
                      startReplay(ratio)
                    }}
                    aria-label={
                      canReplay
                        ? `Tap waveform to replay last ${formatReplaySec(bufferedSec)} from any point`
                        : 'Speech waveform preview'
                    }
                    className="flex h-10 flex-1 items-center gap-[2px] rounded-m3-sm border border-outline-variant/30 bg-surface-low px-2 py-1.5 active:opacity-90 disabled:opacity-55"
                  >
                    {replayWaveform.map((amp, idx) => {
                      const barPos = (idx + 0.5) / WAVEFORM_BARS
                      const played = playingReplay && barPos <= replayProgress
                      const barHeight = Math.max(14, Math.round(amp * 100))
                      return (
                        <span
                          key={idx}
                          className={`flex-1 rounded-full ${
                            !canReplay
                              ? 'bg-outline-variant/45'
                              : played
                                ? 'bg-primary'
                                : 'bg-primary/35'
                          }`}
                          style={{ height: `${barHeight}%` }}
                        />
                      )
                    })}
                  </button>
                </div>
              </div>
            )
          })()}

          {/* Target Range Presets & Fine-Tuning */}
          <div className="space-y-2.5 rounded-m3-md border border-outline-variant/40 bg-surface-lowest p-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {PITCH_PRESETS.map((preset) => {
                const active = prefs.minHz === preset.minHz && prefs.maxHz === preset.maxHz
                return (
                  <button
                    key={preset.id}
                    id={`voice-pitch-preset-${preset.id}`}
                    type="button"
                    onClick={() => updateRange(preset.minHz, preset.maxHz, preset.defaultToneHz)}
                    className={`h-8 rounded-full px-2.5 text-[11px] font-semibold ${
                      active
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container text-on-surface-variant active:bg-surface-high'
                    }`}
                  >
                    {preset.label} ({preset.minHz}–{preset.maxHz})
                  </button>
                )
              })}
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-m3-sm bg-surface-low p-1.5">
                <p className="text-[10px] font-medium uppercase text-on-surface-variant">Min Hz</p>
                <div className="mt-1 flex items-center justify-center gap-1">
                  <button
                    type="button"
                    onClick={() => updateRange(prefs.minHz - 5, prefs.maxHz, prefs.toneHz)}
                    className="h-6 w-6 rounded-full bg-surface-container text-xs font-bold text-on-surface"
                    aria-label="Decrease minimum Hz"
                  >
                    −
                  </button>
                  <span className="w-8 text-xs font-semibold text-on-surface tabular-nums">
                    {prefs.minHz}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateRange(prefs.minHz + 5, prefs.maxHz, prefs.toneHz)}
                    className="h-6 w-6 rounded-full bg-surface-container text-xs font-bold text-on-surface"
                    aria-label="Increase minimum Hz"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="rounded-m3-sm bg-surface-low p-1.5">
                <p className="text-[10px] font-medium uppercase text-on-surface-variant">Max Hz</p>
                <div className="mt-1 flex items-center justify-center gap-1">
                  <button
                    type="button"
                    onClick={() => updateRange(prefs.minHz, prefs.maxHz - 5, prefs.toneHz)}
                    className="h-6 w-6 rounded-full bg-surface-container text-xs font-bold text-on-surface"
                    aria-label="Decrease maximum Hz"
                  >
                    −
                  </button>
                  <span className="w-8 text-xs font-semibold text-on-surface tabular-nums">
                    {prefs.maxHz}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateRange(prefs.minHz, prefs.maxHz + 5, prefs.toneHz)}
                    className="h-6 w-6 rounded-full bg-surface-container text-xs font-bold text-on-surface"
                    aria-label="Increase maximum Hz"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="rounded-m3-sm bg-surface-low p-1.5">
                <p className="text-[10px] font-medium uppercase text-on-surface-variant">Tone Hz</p>
                <div className="mt-1 flex items-center justify-center gap-1">
                  <button
                    type="button"
                    onClick={() => updateRange(prefs.minHz, prefs.maxHz, prefs.toneHz - 5)}
                    className="h-6 w-6 rounded-full bg-surface-container text-xs font-bold text-on-surface"
                    aria-label="Decrease reference tone Hz"
                  >
                    −
                  </button>
                  <span className="w-8 text-xs font-semibold text-primary tabular-nums">
                    {prefs.toneHz}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateRange(prefs.minHz, prefs.maxHz, prefs.toneHz + 5)}
                    className="h-6 w-6 rounded-full bg-surface-container text-xs font-bold text-on-surface"
                    aria-label="Increase reference tone Hz"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
})
