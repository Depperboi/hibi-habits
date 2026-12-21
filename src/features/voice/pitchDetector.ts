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

export function computeMedian(values: readonly number[]): number | null {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  if (sorted.length % 2 === 1) return sorted[mid]
  return (sorted[mid - 1] + sorted[mid]) / 2
}

/**
 * YIN fundamental frequency estimator tuned for human speech (65 Hz - 480 Hz).
 * Runs 100% locally in real time without recording or leaving the device.
 */
export function detectPitchYin(
  buffer: Float32Array,
  sampleRate: number,
  minHz = 65,
  maxHz = 480,
): PitchReading | null {
  const n = buffer.length
  const half = Math.floor(n / 2)
  if (half < 64 || sampleRate <= 0) return null

  let sumSq = 0
  for (let i = 0; i < n; i++) {
    const s = buffer[i]
    sumSq += s * s
  }
  const rms = Math.sqrt(sumSq / n)
  if (rms < 0.011) return null

  const minTau = Math.max(2, Math.floor(sampleRate / maxHz))
  const maxTau = Math.min(half - 1, Math.ceil(sampleRate / minHz))
  if (maxTau <= minTau + 2) return null

  const diff = new Float32Array(maxTau + 1)
  for (let tau = 1; tau <= maxTau; tau++) {
    let sum = 0
    for (let j = 0; j < half; j++) {
      const delta = buffer[j] - buffer[j + tau]
      sum += delta * delta
    }
    diff[tau] = sum
  }

  const cmnd = new Float32Array(maxTau + 1)
  cmnd[0] = 1
  let runningSum = 0
  for (let tau = 1; tau <= maxTau; tau++) {
    runningSum += diff[tau]
    cmnd[tau] = runningSum > 0 ? (diff[tau] * tau) / runningSum : 1
  }

  const threshold = 0.16
  let tauEstimate = -1
  for (let tau = minTau; tau <= maxTau; tau++) {
    if (cmnd[tau] < threshold) {
      while (tau + 1 <= maxTau && cmnd[tau + 1] < cmnd[tau]) {
        tau++
      }
      tauEstimate = tau
      break
    }
  }

  if (tauEstimate === -1) {
    let bestTau = -1
    let bestVal = 0.24
    for (let tau = minTau; tau <= maxTau; tau++) {
      if (cmnd[tau] < bestVal) {
        bestVal = cmnd[tau]
        bestTau = tau
      }
    }
    if (bestTau === -1) return null
    tauEstimate = bestTau
  }

  // Parabolic interpolation around tauEstimate for sub-sample accuracy.
  let betterTau = tauEstimate
  if (tauEstimate > 1 && tauEstimate < maxTau) {
    const s0 = cmnd[tauEstimate - 1]
    const s1 = cmnd[tauEstimate]
    const s2 = cmnd[tauEstimate + 1]
    const denom = 2 * (2 * s1 - s2 - s0)
    if (Math.abs(denom) > 1e-6) {
      const shift = (s2 - s0) / denom
      if (Math.abs(shift) < 1) {
        betterTau = tauEstimate + shift
      }
    }
  }

  const hz = sampleRate / betterTau
  if (!Number.isFinite(hz) || hz < minHz || hz > maxHz) return null

  return {
    hz,
    clarity: Math.max(0, Math.min(1, 1 - cmnd[tauEstimate])),
    rms,
  }
}
