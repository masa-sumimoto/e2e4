import { describe, expect, it } from 'vitest'
import { DEFAULT_SPACE, echoSeconds, spaceMix } from './space'

describe('spaceMix', () => {
  it('is fully dry at 0', () => {
    expect(spaceMix(0)).toEqual({ dry: 1, reverb: 0, echo: 0, feedback: 0.15 })
  })

  it('adds reverb and echo as the knob turns up, and eases the dry sound', () => {
    const low = spaceMix(0.2)
    const high = spaceMix(1)
    expect(high.reverb).toBeGreaterThan(low.reverb)
    expect(high.echo).toBeGreaterThan(low.echo)
    expect(high.dry).toBeLessThan(low.dry)
  })

  it('keeps echo feedback safely below 1 and clamps nonsense', () => {
    expect(spaceMix(1).feedback).toBeLessThan(0.5)
    expect(spaceMix(5)).toEqual(spaceMix(1))
    expect(spaceMix(Number.NaN)).toEqual(spaceMix(DEFAULT_SPACE))
  })
})

describe('echoSeconds', () => {
  it('is an eighth note', () => {
    expect(echoSeconds(120)).toBe(0.25)
    expect(echoSeconds(60)).toBe(0.5)
  })
})
