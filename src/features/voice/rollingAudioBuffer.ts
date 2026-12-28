export interface ExtractedAudioClip {
  samples: Float32Array
  sampleRate: number
  durationSec: number
  waveform: number[]
}

const DEFAULT_MAX_SECONDS = 15
const DEFAULT_WAVEFORM_BARS = 28

/**
 * Fixed-size in-memory circular PCM audio buffer for instant speech replay.
 * Never persists to disk or storage; lives strictly in RAM while active.
 */
export class RollingAudioBuffer {
  private readonly maxSeconds: number
  private buffer = new Float32Array(0)
  private sampleRate = 0
  private writeIndex = 0
  private filledSamples = 0

  constructor(maxSeconds = DEFAULT_MAX_SECONDS) {
    this.maxSeconds = maxSeconds
  }

  configure(sampleRate: number): void {
    const safeRate = Math.max(8000, Math.min(96000, Math.round(sampleRate)))
    const needed = Math.round(safeRate * this.maxSeconds)
    if (this.sampleRate === safeRate && this.buffer.length === needed) {
      return
    }
    this.sampleRate = safeRate
    this.buffer = new Float32Array(needed)
    this.writeIndex = 0
    this.filledSamples = 0
  }

  write(chunk: Float32Array): void {
    const cap = this.buffer.length
    if (cap === 0 || chunk.length === 0) return

    let offset = 0
    let remaining = chunk.length

    // If a single chunk somehow exceeds capacity, keep only its trailing tail.
    if (remaining >= cap) {
      offset = remaining - cap
      remaining = cap
      this.writeIndex = 0
      this.filledSamples = cap
    }

    while (remaining > 0) {
      const spaceToEnd = cap - this.writeIndex
      const copyLen = Math.min(spaceToEnd, remaining)
      this.buffer.set(chunk.subarray(offset, offset + copyLen), this.writeIndex)
      this.writeIndex = (this.writeIndex + copyLen) % cap
      offset += copyLen
      remaining -= copyLen
      if (this.filledSamples < cap) {
        this.filledSamples = Math.min(cap, this.filledSamples + copyLen)
      }
    }
  }

  clear(): void {
    this.writeIndex = 0
    this.filledSamples = 0
    if (this.buffer.length > 0) {
      this.buffer.fill(0)
    }
  }

  getSampleRate(): number {
    return this.sampleRate
  }

  getDurationSeconds(): number {
    if (this.sampleRate <= 0) return 0
    return this.filledSamples / this.sampleRate
  }

  /**
   * Computes a lightweight normalized amplitude envelope (0..1) over the most recent
   * `windowSeconds` without copying the underlying PCM buffer.
   */
  getWaveformPreview(windowSeconds: number, bars = DEFAULT_WAVEFORM_BARS): number[] {
    if (this.sampleRate <= 0 || this.filledSamples === 0 || bars <= 0) {
      return Array.from({ length: Math.max(0, bars) }, () => 0)
    }
    const cap = this.buffer.length
    const count = Math.min(
      this.filledSamples,
      Math.max(1, Math.round(Math.min(windowSeconds, this.maxSeconds) * this.sampleRate)),
    )
    const startIdx = (this.writeIndex - count + cap) % cap
    const rawLevels = new Float32Array(bars)
    let maxLevel = 0

    for (let b = 0; b < bars; b++) {
      const bStart = Math.floor((b * count) / bars)
      const bEnd = Math.max(bStart + 1, Math.floor(((b + 1) * count) / bars))
      const bLen = bEnd - bStart
      const stride = Math.max(1, Math.floor(bLen / 64))
      let mean = 0
      let samplesRead = 0
      for (let i = bStart; i < bEnd; i += stride) {
        mean += this.buffer[(startIdx + i) % cap]
        samplesRead++
      }
      mean = samplesRead > 0 ? mean / samplesRead : 0

      let sumSq = 0
      for (let i = bStart; i < bEnd; i += stride) {
        const s = this.buffer[(startIdx + i) % cap] - mean
        sumSq += s * s
      }
      const rms = samplesRead > 0 ? Math.sqrt(sumSq / samplesRead) : 0
      rawLevels[b] = rms
      if (rms > maxLevel) maxLevel = rms
    }

    const normFloor = Math.max(maxLevel, 0.015)
    const out: number[] = new Array(bars)
    for (let b = 0; b < bars; b++) {
      const normalized = Math.min(1, rawLevels[b] / normFloor)
      // Slight gamma curve makes soft consonants visible without hiding loud vowels.
      out[b] = rawLevels[b] < 0.002 ? 0 : Math.pow(normalized, 0.75)
    }
    return out
  }

  /**
   * Extracts up to `windowSeconds` of the most recent recorded audio in chronological order,
   * removing DC offset, gently normalizing quiet phone-mic levels, and applying click-free fades.
   */
  extractRecent(windowSeconds: number, bars = DEFAULT_WAVEFORM_BARS): ExtractedAudioClip | null {
    if (this.sampleRate <= 0 || this.filledSamples === 0) return null

    const cap = this.buffer.length
    const clampedSec = Math.max(0.5, Math.min(this.maxSeconds, windowSeconds))
    const count = Math.min(this.filledSamples, Math.round(clampedSec * this.sampleRate))
    if (count < Math.round(this.sampleRate * 0.15)) return null

    const samples = new Float32Array(count)
    const startIdx = (this.writeIndex - count + cap) % cap
    const firstPart = Math.min(count, cap - startIdx)
    samples.set(this.buffer.subarray(startIdx, startIdx + firstPart), 0)
    if (firstPart < count) {
      samples.set(this.buffer.subarray(0, count - firstPart), firstPart)
    }

    // Remove DC bias so playback starts cleanly without speaker thumps.
    let mean = 0
    for (let i = 0; i < count; i++) {
      mean += samples[i]
    }
    mean /= count

    let peak = 0
    for (let i = 0; i < count; i++) {
      const centered = samples[i] - mean
      samples[i] = centered
      const abs = Math.abs(centered)
      if (abs > peak) peak = abs
    }

    // Auto-normalize raw mic gain (capped at +18 dB so room noise isn't amplified excessively).
    if (peak > 0.004) {
      const gain = Math.min(8, 0.85 / peak)
      if (Math.abs(gain - 1) > 0.02) {
        for (let i = 0; i < count; i++) {
          samples[i] *= gain
        }
      }
    }

    // 12 ms smooth fade-in and fade-out to eliminate edge clicks.
    const fadeLen = Math.min(Math.floor(count / 4), Math.round(this.sampleRate * 0.012))
    for (let i = 0; i < fadeLen; i++) {
      const factor = i / fadeLen
      samples[i] *= factor
      samples[count - 1 - i] *= factor
    }

    return {
      samples,
      sampleRate: this.sampleRate,
      durationSec: count / this.sampleRate,
      waveform: this.getWaveformPreview(clampedSec, bars),
    }
  }
}

export const ROLLING_CAPTURE_WORKLET_NAME = 'hibi-rolling-capture'

/**
 * Inline AudioWorkletProcessor code that batches 128-sample Web Audio quanta into
 * 2048-sample mono Float32Array chunks (~42 ms) and transfers them zero-copy to the main thread.
 */
export const ROLLING_CAPTURE_WORKLET_SOURCE = `
class RollingCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this._chunkSize = 2048;
    this._chunk = new Float32Array(this._chunkSize);
    this._offset = 0;
  }

  process(inputs) {
    const input = inputs[0];
    if (input && input[0] && input[0].length > 0) {
      const ch = input[0];
      let idx = 0;
      while (idx < ch.length) {
        const space = this._chunkSize - this._offset;
        const copyLen = Math.min(space, ch.length - idx);
        this._chunk.set(ch.subarray(idx, idx + copyLen), this._offset);
        this._offset += copyLen;
        idx += copyLen;
        if (this._offset >= this._chunkSize) {
          this.port.postMessage(this._chunk, [this._chunk.buffer]);
          this._chunk = new Float32Array(this._chunkSize);
          this._offset = 0;
        }
      }
    }
    return true;
  }
}
registerProcessor('${ROLLING_CAPTURE_WORKLET_NAME}', RollingCaptureProcessor);
`
