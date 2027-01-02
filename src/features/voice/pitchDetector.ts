export interface PitchReading {
  hz: number
  clarity: number
  rms: number
}

export interface NoteInfo {
  note: string
  cents: number
}

export interface PitchPreset {
  id: 'feminine' | 'androgynous' | 'masculine'
  label: string
  minHz: number
  maxHz: number
  defaultToneHz: number
}

export interface YinOptions {
  minHz?: number
  maxHz?: number
  prevHz?: number | null
}

export interface TrackedPitchFrame {
  hz: number | null
  isVocalFry: boolean
}

export const PITCH_PRESETS: readonly PitchPreset[] = [
  {
    id: 'feminine',
    label: 'Feminine',
    minHz: 165,
    maxHz: 255,
    defaultToneHz: 200,
  },
  {
    id: 'androgynous',
    label: 'Androgynous',
    minHz: 135,
    maxHz: 185,
    defaultToneHz: 160,
  },
  {
    id: 'masculine',
    label: 'Masculine',
    minHz: 85,
    maxHz: 155,
    defaultToneHz: 120,
  },
] as const

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const

// Reusable scratch buffers to keep mobile frame analysis allocation-free.
let scratchCentered = new Float32Array(0)
let scratchDiff = new Float32Array(0)
let scratchCmnd = new Float32Array(0)

export function hzToNoteInfo(hz: number): NoteInfo {
  const exactMidi = 69 + 12 * Math.log2(hz / 440)
  const nearestMidi = Math.round(exactMidi)
  const cents = Math.round((exactMidi - nearestMidi) * 100)
  const noteIdx = ((nearestMidi % 12) + 12) % 12
  const octave = Math.floor(nearestMidi / 12) - 1
  return {
    note: `${NOTE_NAMES[noteIdx]}${octave}`,
    cents,
  }
}

export function semitoneDistance(aHz: number, bHz: number): number {
  if (aHz <= 0 || bHz <= 0) return Infinity
  return Math.abs(12 * Math.log2(aHz / bHz))
}

export function computeMedian(values: readonly number[]): number | null {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  if (sorted.length % 2 === 1) return sorted[mid]
  return (sorted[mid - 1] + sorted[mid]) / 2
}

function refineTauParabolic(cmnd: Float32Array, tau: number, maxTau: number): number {
  if (tau <= 1 || tau >= maxTau) return tau
  const s0 = cmnd[tau - 1]
  const s1 = cmnd[tau]
  const s2 = cmnd[tau + 1]
  const denom = 2 * (2 * s1 - s2 - s0)
  if (Math.abs(denom) <= 1e-6) return tau
  const shift = (s2 - s0) / denom
  return Math.abs(shift) < 1 ? tau + shift : tau
}

function findLocalMinimumTau(
  cmnd: Float32Array,
  centerTau: number,
  radius: number,
  minTau: number,
  maxTau: number,
): { tau: number; val: number } | null {
  const lo = Math.max(minTau, Math.floor(centerTau - radius))
  const hi = Math.min(maxTau, Math.ceil(centerTau + radius))
  if (lo > hi) return null
  let bestTau = lo
  let bestVal = cmnd[lo]
  for (let t = lo + 1; t <= hi; t++) {
    if (cmnd[t] < bestVal) {
      bestVal = cmnd[t]
      bestTau = t
    }
  }
  return { tau: bestTau, val: bestVal }
}

/**
 * Speech-tuned YIN fundamental frequency estimator (60 Hz - 420 Hz) with DC removal,
 * unvoiced consonant ZCR gating, and octave-error suppression.
 */
export function detectPitchYin(
  buffer: Float32Array,
  sampleRate: number,
  options: YinOptions = {},
): PitchReading | null {
  const minHz = options.minHz ?? 60
  const maxHz = options.maxHz ?? 420
  const prevHz = options.prevHz ?? null

  const n = buffer.length
  const half = Math.floor(n / 2)
  if (half < 64 || sampleRate <= 0) return null

  if (scratchCentered.length !== n) {
    scratchCentered = new Float32Array(n)
  }

  // Remove DC offset so microphone bias doesn't distort RMS or YIN differences.
  let mean = 0
  for (let i = 0; i < n; i++) {
    mean += buffer[i]
  }
  mean /= n

  let sumSq = 0
  let zeroCrossings = 0
  let prevSample = buffer[0] - mean
  scratchCentered[0] = prevSample
  sumSq += prevSample * prevSample

  for (let i = 1; i < n; i++) {
    const s = buffer[i] - mean
    scratchCentered[i] = s
    sumSq += s * s
    if ((s >= 0 && prevSample < 0) || (s < 0 && prevSample >= 0)) {
      zeroCrossings++
    }
    prevSample = s
  }

  const rms = Math.sqrt(sumSq / n)
  if (rms < 0.013) return null

  // Reject sharp unvoiced fricatives/sibilants (s, sh, f, t, k) that have high zero-crossing rates.
  const zcr = zeroCrossings / (n - 1)
  if (zcr > 0.2) return null

  const minTau = Math.max(2, Math.floor(sampleRate / maxHz))
  const maxTau = Math.min(half - 1, Math.ceil(sampleRate / minHz))
  if (maxTau <= minTau + 2) return null

  const needed = maxTau + 1
  if (scratchDiff.length < needed) {
    scratchDiff = new Float32Array(needed)
    scratchCmnd = new Float32Array(needed)
  }

  for (let tau = 1; tau <= maxTau; tau++) {
    let sum = 0
    for (let j = 0; j < half; j++) {
      const delta = scratchCentered[j] - scratchCentered[j + tau]
      sum += delta * delta
    }
    scratchDiff[tau] = sum
  }

  scratchCmnd[0] = 1
  let runningSum = 0
  for (let tau = 1; tau <= maxTau; tau++) {
    runningSum += scratchDiff[tau]
    scratchCmnd[tau] = runningSum > 0 ? (scratchDiff[tau] * tau) / runningSum : 1
  }

  const threshold = 0.14
  let tauEstimate = -1
  for (let tau = minTau; tau <= maxTau; tau++) {
    if (scratchCmnd[tau] < threshold) {
      while (tau + 1 <= maxTau && scratchCmnd[tau + 1] < scratchCmnd[tau]) {
        tau++
      }
      tauEstimate = tau
      break
    }
  }

  if (tauEstimate === -1) {
    let bestTau = -1
    let bestVal = 0.19
    for (let tau = minTau; tau <= maxTau; tau++) {
      if (scratchCmnd[tau] < bestVal) {
        bestVal = scratchCmnd[tau]
        bestTau = tau
      }
    }
    if (bestTau === -1) return null
    tauEstimate = bestTau
  }

  // Guard against octave-up locking onto the 2nd harmonic: only check 2*tau when tauEstimate has
  // noticeable odd-harmonic residual (> 0.03) and 2*tau is substantially cleaner.
  const doubleTau = tauEstimate * 2
  const primaryVal = scratchCmnd[tauEstimate]
  if (primaryVal > 0.03 && doubleTau <= maxTau - 2) {
    const subMin = findLocalMinimumTau(scratchCmnd, doubleTau, 3, minTau, maxTau)
    if (subMin && subMin.val < primaryVal * 0.55 && primaryVal - subMin.val > 0.025) {
      tauEstimate = subMin.tau
    }
  }

  // Temporal continuity hint: if candidate jumped roughly an octave from prevHz, prefer the continuous lag if clean.
  if (prevHz && prevHz >= minHz && prevHz <= maxHz) {
    const candHz = sampleRate / tauEstimate
    const ratio = candHz / prevHz
    const looksOctaveError = (ratio > 1.8 && ratio < 2.22) || (ratio > 0.45 && ratio < 0.56)
    if (looksOctaveError) {
      const expectedTau = sampleRate / prevHz
      const contMin = findLocalMinimumTau(
        scratchCmnd,
        expectedTau,
        Math.max(4, Math.round(expectedTau * 0.14)),
        minTau,
        maxTau,
      )
      if (contMin && contMin.val < 0.19) {
        tauEstimate = contMin.tau
      }
    }
  }

  const betterTau = refineTauParabolic(scratchCmnd, tauEstimate, maxTau)
  const hz = sampleRate / betterTau
  if (!Number.isFinite(hz) || hz < minHz || hz > maxHz) return null

  return {
    hz,
    clarity: Math.max(0, Math.min(1, 1 - scratchCmnd[tauEstimate])),
    rms,
  }
}

export interface SessionPitchStats {
  medianHz: number | null
  p10Hz: number | null
  p25Hz: number | null
  p75Hz: number | null
  p90Hz: number | null
  iqrSemitones: number | null
  inTargetPct: number | null
  belowTargetPct: number | null
  aboveTargetPct: number | null
  sampleCount: number
  fryCount: number
}

const HIST_MIN_HZ = 60
const HIST_MAX_HZ = 420
const HIST_SIZE = HIST_MAX_HZ - HIST_MIN_HZ + 1

/**
 * Stateful speech pitch smoother that filters out single-frame consonant clicks,
 * suppresses transient octave spikes, gently smooths intonation contours,
 * flags low vocal fry separately from modal speaking pitch, and accumulates
 * exact full-session pitch distribution stats in constant memory until reset().
 */
export class SpeechPitchTracker {
  private lastVoicedAtMs = 0
  private recentWindow: number[] = []
  private smoothedHz: number | null = null
  private pending: { hz: number; count: number; lastMs: number } | null = null
  private hzHistogram = new Uint32Array(HIST_SIZE)
  private modalSampleCount = 0
  private fryCount = 0

  reset(): void {
    this.resetPhrase()
    this.hzHistogram.fill(0)
    this.modalSampleCount = 0
    this.fryCount = 0
  }

  resetPhrase(): void {
    this.lastVoicedAtMs = 0
    this.recentWindow = []
    this.smoothedHz = null
    this.pending = null
  }

  getLastStableHz(): number | null {
    return this.smoothedHz
  }

  /**
   * Computes an exact linear-interpolated quantile (0..1) directly from the
   * constant-size integer Hz histogram in O(361) time.
   */
  private getQuantileHz(q: number): number | null {
    const n = this.modalSampleCount
    if (n === 0) return null
    const clampedQ = Math.max(0, Math.min(1, q))
    const pos = clampedQ * (n - 1)
    const lowRank = Math.floor(pos)
    const highRank = Math.ceil(pos)
    const frac = pos - lowRank

    let cumulative = 0
    let lowHz = -1
    let highHz = -1
    for (let bin = 0; bin < HIST_SIZE; bin++) {
      const count = this.hzHistogram[bin]
      if (count === 0) continue
      cumulative += count
      if (lowHz === -1 && cumulative > lowRank) {
        lowHz = HIST_MIN_HZ + bin
      }
      if (cumulative > highRank) {
        highHz = HIST_MIN_HZ + bin
        break
      }
    }
    if (lowHz === -1 || highHz === -1) return null
    return lowHz + frac * (highHz - lowHz)
  }

  getStats(minHz: number, maxHz: number): SessionPitchStats {
    const n = this.modalSampleCount
    if (n === 0) {
      return {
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
        fryCount: this.fryCount,
      }
    }

    const p10 = this.getQuantileHz(0.1)
    const p25 = this.getQuantileHz(0.25)
    const p50 = this.getQuantileHz(0.5)
    const p75 = this.getQuantileHz(0.75)
    const p90 = this.getQuantileHz(0.9)

    const loBin = Math.max(0, Math.min(HIST_SIZE, Math.ceil(minHz) - HIST_MIN_HZ))
    const hiBin = Math.max(-1, Math.min(HIST_SIZE - 1, Math.floor(maxHz) - HIST_MIN_HZ))

    let below = 0
    let inside = 0
    let above = 0
    for (let bin = 0; bin < HIST_SIZE; bin++) {
      const c = this.hzHistogram[bin]
      if (c === 0) continue
      if (bin < loBin) {
        below += c
      } else if (bin > hiBin) {
        above += c
      } else {
        inside += c
      }
    }

    const iqrSemitones =
      p25 !== null && p75 !== null && p25 > 0 && p75 >= p25
        ? Math.round(12 * Math.log2(p75 / p25) * 10) / 10
        : null

    return {
      medianHz: p50 !== null ? Math.round(p50) : null,
      p10Hz: p10 !== null ? Math.round(p10) : null,
      p25Hz: p25 !== null ? Math.round(p25) : null,
      p75Hz: p75 !== null ? Math.round(p75) : null,
      p90Hz: p90 !== null ? Math.round(p90) : null,
      iqrSemitones,
      inTargetPct: Math.round((inside / n) * 100),
      belowTargetPct: Math.round((below / n) * 100),
      aboveTargetPct: Math.round((above / n) * 100),
      sampleCount: n,
      fryCount: this.fryCount,
    }
  }

  /**
   * Produces a lightly Gaussian-smoothed normalized density curve (0..1) across
   * `[minHz, maxHz]` for rendering the session pitch spread silhouette.
   */
  getDensityCurve(minHz: number, maxHz: number, binCount = 70): Float32Array {
    const out = new Float32Array(binCount)
    if (this.modalSampleCount === 0 || binCount <= 1 || maxHz <= minHz) {
      return out
    }

    const raw = new Float32Array(binCount)
    const span = maxHz - minHz
    for (let bin = 0; bin < HIST_SIZE; bin++) {
      const c = this.hzHistogram[bin]
      if (c === 0) continue
      const hz = HIST_MIN_HZ + bin
      const idx = Math.floor(((hz - minHz) / span) * binCount)
      const clamped = Math.max(0, Math.min(binCount - 1, idx))
      raw[clamped] += c
    }

    // 5-tap Gaussian smooth so the voice distribution forms a clean silhouette without jagged 1-Hz spikes.
    const kernel = [0.09, 0.22, 0.38, 0.22, 0.09]
    let maxVal = 0
    for (let i = 0; i < binCount; i++) {
      let sum = 0
      for (let k = -2; k <= 2; k++) {
        const j = i + k
        if (j >= 0 && j < binCount) {
          sum += raw[j] * kernel[k + 2]
        }
      }
      out[i] = sum
      if (sum > maxVal) maxVal = sum
    }

    if (maxVal > 0) {
      for (let i = 0; i < binCount; i++) {
        out[i] /= maxVal
      }
    }
    return out
  }

  push(reading: PitchReading | null, nowMs: number, targetMinHz: number): TrackedPitchFrame {
    if (this.smoothedHz !== null && nowMs - this.lastVoicedAtMs > 240) {
      this.recentWindow = []
      this.smoothedHz = null
      this.pending = null
    }

    if (!reading) {
      return { hz: null, isVocalFry: false }
    }

    // 1) Phrase onset confirmation: require 2 consecutive nearby voiced frames to ignore plosive pops.
    if (this.smoothedHz === null) {
      if (
        this.pending &&
        nowMs - this.pending.lastMs <= 160 &&
        semitoneDistance(reading.hz, this.pending.hz) <= 5
      ) {
        const initHz = (this.pending.hz + reading.hz) / 2
        this.pending = null
        this.smoothedHz = initHz
        this.recentWindow = [initHz]
        this.lastVoicedAtMs = nowMs
      } else {
        this.pending = { hz: reading.hz, count: 1, lastMs: nowMs }
        return { hz: null, isVocalFry: false }
      }
    } else {
      // 2) Large jump / octave-spike guard: hold sudden >6.5-semitone jumps until 2 consecutive frames confirm.
      if (semitoneDistance(reading.hz, this.smoothedHz) > 6.5) {
        if (
          this.pending &&
          nowMs - this.pending.lastMs <= 160 &&
          semitoneDistance(reading.hz, this.pending.hz) <= 4
        ) {
          // Confirmed genuine pitch shift (e.g. expressive inflection or drop into vocal fry).
          const confirmed = (this.pending.hz + reading.hz) / 2
          this.pending = null
          this.recentWindow = [confirmed]
          this.smoothedHz = confirmed
          this.lastVoicedAtMs = nowMs
        } else {
          this.pending = { hz: reading.hz, count: 1, lastMs: nowMs }
          return {
            hz: Math.round(this.smoothedHz),
            isVocalFry: this.classifyVocalFry(this.smoothedHz, targetMinHz),
          }
        }
      } else {
        this.pending = null
        this.recentWindow.push(reading.hz)
        if (this.recentWindow.length > 3) {
          this.recentWindow.shift()
        }
        const med = computeMedian(this.recentWindow) ?? reading.hz
        const alpha = semitoneDistance(med, this.smoothedHz) > 2 ? 0.65 : 0.45
        this.smoothedHz = this.smoothedHz + alpha * (med - this.smoothedHz)
        this.lastVoicedAtMs = nowMs
      }
    }

    const finalHz = this.smoothedHz
    const isVocalFry = this.classifyVocalFry(finalHz, targetMinHz)
    if (isVocalFry) {
      this.fryCount++
    } else {
      const bin = Math.max(0, Math.min(HIST_SIZE - 1, Math.round(finalHz) - HIST_MIN_HZ))
      this.hzHistogram[bin]++
      this.modalSampleCount++
    }

    return {
      hz: Math.round(finalHz),
      isVocalFry,
    }
  }

  private classifyVocalFry(hz: number, targetMinHz: number): boolean {
    if (hz < 105 && targetMinHz >= 125) return true
    if (this.modalSampleCount >= 8) {
      const modalMed = this.getQuantileHz(0.5)
      if (modalMed !== null) {
        if (modalMed >= 140 && hz < 108 && semitoneDistance(hz, modalMed) >= 5.5) {
          return true
        }
        if (modalMed >= 100 && hz < 75 && semitoneDistance(hz, modalMed) >= 4.5) {
          return true
        }
      }
    }
    return false
  }
}
