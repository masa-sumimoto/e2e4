import { chordToMidi, midiToHz } from '../shared/notes'
import type { Chord } from '../shared/types'

/**
 * A tiny chord synth on Web Audio.
 * Browsers start an AudioContext "suspended" until the user clicks inside the
 * iframe, so enable() must run from a click; after that, selection-triggered
 * plays keep working (verified in the v0.0 spike).
 */
export class ChordSynth {
  private ctx: AudioContext | null = null
  private muted = true

  get state(): AudioContextState | 'off' {
    return this.ctx && !this.muted ? this.ctx.state : 'off'
  }

  async enable(onStateChange: () => void): Promise<void> {
    if (!this.ctx) {
      this.ctx = new AudioContext()
      this.ctx.addEventListener('statechange', onStateChange)
    }
    this.muted = false
    await this.ctx.resume()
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
    master.gain.exponentialRampToValueAtTime(0.16, now + 0.03)
    const ring = Math.max(0.4, Math.min(2.2, ringSec))
    master.gain.exponentialRampToValueAtTime(0.0001, now + ring)
    master.connect(ctx.destination)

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
