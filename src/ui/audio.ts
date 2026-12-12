import { chordToMidi, midiToHz } from '../shared/notes'
import { NEUTRAL_TONE, cutoffHz, resonanceMakeup, resonanceQ, type Tone } from '../shared/tone'
import type { Chord } from '../shared/types'

/**
 * A tiny chord synth on Web Audio.
 * Browsers start an AudioContext "suspended" until the user clicks inside the
 * iframe, so enable() must run from a click; after that, selection-triggered
 * plays keep working (verified in the v0.0 spike).
 */
/** Peak level of one chord (before the filter). Raised from 0.16 (about +9 dB); measured peaks stay near 0.5 at worst, and the limiter guards the rest. */
const PEAK = 0.45

export class ChordSynth {
  private ctx: AudioContext | null = null
  private muted = true
  // Every chord runs through one shared low-pass filter, so turning the Tone knobs
  // also reshapes chords that are still ringing (a filter sweep).
  private filter: BiquadFilterNode | null = null
  private makeup: GainNode | null = null
  private limiter: DynamicsCompressorNode | null = null
  private tone: Tone = NEUTRAL_TONE

  get state(): AudioContextState | 'off' {
    return this.ctx && !this.muted ? this.ctx.state : 'off'
  }

  async enable(onStateChange: () => void): Promise<void> {
    if (!this.ctx) {
      this.ctx = new AudioContext()
      this.ctx.addEventListener('statechange', onStateChange)
      this.filter = this.ctx.createBiquadFilter()
      this.filter.type = 'lowpass'
      this.makeup = this.ctx.createGain()
      // A limiter at the very end: only the loudest moments (overlapping chords in
      // step playback, high resonance) are pulled down, so the level can stay high
      // without clipping.
      this.limiter = this.ctx.createDynamicsCompressor()
      this.limiter.threshold.value = -6
      this.limiter.knee.value = 6
      this.limiter.ratio.value = 12
      this.limiter.attack.value = 0.003
      this.limiter.release.value = 0.25
      this.filter.connect(this.makeup)
      this.makeup.connect(this.limiter)
      this.limiter.connect(this.ctx.destination)
      this.applyTone(0)
    }
    this.muted = false
    await this.ctx.resume()
  }

  /** Updates the filter; glides briefly so turning a knob does not click. */
  setTone(tone: Tone): void {
    this.tone = tone
    this.applyTone(0.03)
  }

  private applyTone(glideSec: number): void {
    if (!this.ctx || !this.filter || !this.makeup) return
    const now = this.ctx.currentTime
    const set = (param: AudioParam, value: number) =>
      glideSec > 0 ? param.setTargetAtTime(value, now, glideSec) : param.setValueAtTime(value, now)
    set(this.filter.frequency, cutoffHz(this.tone.cutoff))
    set(this.filter.Q, resonanceQ(this.tone.resonance))
    set(this.makeup.gain, resonanceMakeup(this.tone.resonance))
  }

  /** Silences output; play() stays silent until enable() is called again. */
  async mute(): Promise<void> {
    this.muted = true
    if (this.ctx) await this.ctx.suspend()
  }

  /**
   * Returns false when audio is not running (muted, not enabled yet, or blocked).
   * `ringSec` is how long the chord rings; step playback shortens it at fast tempos.
   */
  async play(chord: Chord, ringSec = 2.2): Promise<boolean> {
    const ctx = this.ctx
    if (!ctx || this.muted) return false
    if (ctx.state !== 'running') {
      try {
        await ctx.resume()
      } catch (_e) {
        return false
      }
    }
    if (ctx.state !== 'running') return false

    const now = ctx.currentTime
    const master = ctx.createGain()
    master.gain.setValueAtTime(0.0001, now)
    master.gain.exponentialRampToValueAtTime(PEAK, now + 0.03)
    const ring = Math.max(0.4, Math.min(2.2, ringSec))
    master.gain.exponentialRampToValueAtTime(0.0001, now + ring)
    master.connect(this.filter ?? ctx.destination)

    chordToMidi(chord).forEach((midi, i) => {
      const osc = ctx.createOscillator()
      osc.type = i === 0 ? 'sine' : 'triangle' // round bass, soft upper voices
      osc.frequency.value = midiToHz(midi)
      const gain = ctx.createGain()
      gain.gain.value = i === 0 ? 0.55 : 0.24
      osc.connect(gain)
      gain.connect(master)
      const start = now + i * 0.022 // a slight strum
      osc.start(start)
      osc.stop(now + ring + 0.1)
    })
    return true
  }
}
