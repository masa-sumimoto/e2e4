import { describe, expect, it } from 'vitest'
import { DEFAULT_BPM, MAX_BPM, MIN_BPM, beatMs, clampBpm, noteMs, stepMs } from './tempo'

describe('clampBpm', () => {
  it('keeps the tempo inside the supported range, rounded', () => {
    expect(clampBpm(96.4)).toBe(96)
    expect(clampBpm(10)).toBe(MIN_BPM)
    expect(clampBpm(999)).toBe(MAX_BPM)
  })

  it('falls back to the default for nonsense', () => {
    expect(clampBpm(Number.NaN)).toBe(DEFAULT_BPM)
  })
})

describe('beatMs / noteMs', () => {
  it('gives the textbook values at 120 BPM', () => {
    expect(beatMs(120)).toBe(500) // quarter note
    expect(noteMs(120, 1 / 8)).toBe(250)
    expect(noteMs(120, 1 / 16)).toBe(125)
    expect(noteMs(120, 1)).toBe(2000) // whole note
  })

  it('scales inversely with tempo', () => {
    expect(beatMs(60)).toBe(1000)
    expect(noteMs(96, 1 / 4)).toBe(625)
  })
})

describe('stepMs', () => {
  it('lasts a half note, so 120 BPM gives one step per second', () => {
    expect(stepMs(120)).toBe(1000)
    expect(stepMs(60)).toBe(2000)
  })
})
