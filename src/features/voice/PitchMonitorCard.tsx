import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { ChevronDownIcon, ResetIcon, VoiceIcon, VolumeIcon } from '../../components/Icons'
import { STORAGE_KEYS, readStorageJson, writeStorageJson } from '../../utils/storage'
import {
  PITCH_PRESETS,
  SpeechPitchTracker,
  detectPitchYin,
  hzToNoteInfo,
} from './pitchDetector'

interface PitchPrefs {
  minHz: number
  maxHz: number
  toneHz: number
}

interface TracePoint {
  hz: number
  fry: boolean
}

const DEFAULT_PITCH_PREFS: PitchPrefs = {
  minHz: 165,
  maxHz: 255,
  toneHz: 200,
}

const TRACE_MIN_HZ = 60
const TRACE_MAX_HZ = 340
const MAX_TRACE_POINTS = 100
const ANALYSIS_INTERVAL_MS = 32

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
  return { minHz, maxHz, toneHz }
}

function getCssRgb(varName: string, fallback: string): string {
  const val = getComputedStyle(document.documentElement).getPropertyValue(varName).trim()
  return val ? `rgb(${val})` : fallback
}

function getCssRgba(varName: string, alpha: number, fallback: string): string {
  const val = getComputedStyle(document.documentElement).getPropertyValue(varName).trim()
  return val ? `rgb(${val} / ${alpha})` : fallback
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
  const [medianHz, setMedianHz] = useState<number | null>(null)
  const [inTargetPct, setInTargetPct] = useState<number | null>(null)
  const [sampleCount, setSampleCount] = useState(0)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number | null>(null)
  const trackerRef = useRef<SpeechPitchTracker>(new SpeechPitchTracker())
  const tracePointsRef = useRef<(TracePoint | null)[]>([])
  const prefsRef = useRef(prefs)
  const toneNodesRef = useRef<{
    ctx: AudioContext
    osc: OscillatorNode
    gain: GainNode
    stopTimer: number
  } | null>(null)

  useEffect(() => {
    prefsRef.current = prefs
    writeStorageJson(STORAGE_KEYS.voicePitchPrefs, prefs)
  }, [prefs])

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

  // Redraw target band whenever expanded or range preferences change
  useEffect(() => {
    if (expanded) {
      drawTrace()
    }
  }, [expanded, prefs.minHz, prefs.maxHz, drawTrace])

  const stopListening = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current)
      rafRef.current = null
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
  }, [])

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

  // Always clean up mic & audio oscillator when leaving the Voice tab.
  useEffect(() => {
    return () => {
      stopListening()
      stopTone()
    }
  }, [stopListening, stopTone])

  const startListening = useCallback(async () => {
    setMicError(null)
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

      const buffer = new Float32Array(analyser.fftSize)
      let lastAnalysisAt = 0
      let lastUiUpdate = 0
      let lastTracePush = 0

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

        if (frame.hz !== null) {
          if (timestamp - lastTracePush >= 65) {
            lastTracePush = timestamp
            tracePointsRef.current.push({ hz: frame.hz, fry: frame.isVocalFry })
            if (tracePointsRef.current.length > MAX_TRACE_POINTS) {
              tracePointsRef.current.shift()
            }
            drawTrace()
          }

          if (timestamp - lastUiUpdate >= 85) {
            lastUiUpdate = timestamp
            setLiveHz(frame.hz)
            setLiveFry(frame.isVocalFry)
            const stats = tracker.getStats(prefsRef.current.minHz, prefsRef.current.maxHz)
            setMedianHz(stats.medianHz)
            setInTargetPct(stats.inTargetPct)
            setSampleCount(stats.sampleCount + stats.fryCount)
          }
        } else {
          if (timestamp - lastTracePush >= 65) {
            lastTracePush = timestamp
            tracePointsRef.current.push(null)
            if (tracePointsRef.current.length > MAX_TRACE_POINTS) {
              tracePointsRef.current.shift()
            }
            drawTrace()
          }
          if (timestamp - lastUiUpdate >= 220) {
            lastUiUpdate = timestamp
            setLiveHz(null)
            setLiveFry(false)
          }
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
  }, [drawTrace, stopListening])

  const handleToggleTone = useCallback(() => {
    if (playingTone) {
      stopTone()
      return
    }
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
  }, [playingTone, stopTone])

  const handleResetSessionStats = () => {
    trackerRef.current.reset()
    tracePointsRef.current = []
    setMedianHz(null)
    setInTargetPct(null)
    setSampleCount(0)
    setLiveFry(false)
    drawTrace()
  }

  const updateRange = (minHz: number, maxHz: number, toneHz?: number) => {
    const safeMin = Math.max(70, Math.min(280, Math.round(minHz)))
    const safeMax = Math.max(safeMin + 20, Math.min(360, Math.round(maxHz)))
    const safeTone =
      toneHz !== undefined
        ? Math.max(80, Math.min(340, Math.round(toneHz)))
        : Math.round((safeMin + safeMax) / 2)
    setPrefs({ minHz: safeMin, maxHz: safeMax, toneHz: safeTone })
    const stats = trackerRef.current.getStats(safeMin, safeMax)
    setMedianHz(stats.medianHz)
    setInTargetPct(stats.inTargetPct)
    setSampleCount(stats.sampleCount + stats.fryCount)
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
      aria-label="Offline live pitch monitor"
      className="rounded-m3-lg border border-outline-variant/45 bg-surface-low overflow-hidden"
    >
      <button
        id="voice-pitch-expand-toggle"
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left active:bg-surface-container"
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
                : `Target ${prefs.minHz}–${prefs.maxHz} Hz · 100% local, never recorded`}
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
                  className="inline-flex h-8 items-center rounded-full bg-surface-lowest px-3 text-[11px] font-semibold text-on-surface active:opacity-85"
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

            {/* Rolling Pitch Sparkline Canvas */}
            <div className="mt-3 overflow-hidden rounded-m3-sm border border-outline-variant/35 bg-surface-low">
              <canvas
                ref={canvasRef}
                className="block h-[84px] w-full"
                aria-label="Live pitch trace graph"
              />
            </div>

            {/* Rolling Session Pitch Stats */}
            <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-on-surface-variant">
              <div className="flex items-center gap-3 tabular-nums">
                <span>
                  Median:{' '}
                  <strong className="text-on-surface">
                    {medianHz !== null ? `${medianHz} Hz` : '—'}
                  </strong>
                </span>
                <span>
                  In target:{' '}
                  <strong className="text-primary">
                    {inTargetPct !== null ? `${inTargetPct}%` : '—'}
                  </strong>
                </span>
              </div>
              {sampleCount > 0 && (
                <button
                  type="button"
                  onClick={handleResetSessionStats}
                  className="inline-flex items-center gap-1 rounded-full bg-surface-container px-2 py-0.5 text-[11px] font-semibold text-on-surface-variant active:opacity-80"
                >
                  <ResetIcon size={12} />
                  <span>Clear</span>
                </button>
              )}
            </div>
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
