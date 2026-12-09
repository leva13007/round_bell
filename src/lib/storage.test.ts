import { describe, expect, it } from 'vitest'
import { parseVolume, parseWorkout } from './storage'
import { formatClock, displaySeconds } from './time'

describe('parseWorkout', () => {
  it('returns null for missing or broken data', () => {
    expect(parseWorkout(null)).toBeNull()
    expect(parseWorkout('{not json')).toBeNull()
  })

  it('clamps and snaps values into the allowed ranges', () => {
    const w = parseWorkout(JSON.stringify({ config: { rounds: 99, work: 7, rest: 62, ready: 33 }, overrides: {} }))
    expect(w?.config).toEqual({ rounds: 30, work: 15, rest: 60, ready: 35 })
  })

  it('keeps a get-ready of 0 and caps long ones', () => {
    expect(parseWorkout(JSON.stringify({ config: { ready: 0 } }))?.config.ready).toBe(0)
    expect(parseWorkout(JSON.stringify({ config: { ready: 999 } }))?.config.ready).toBe(120)
  })

  it('falls back to defaults for invalid fields and drops junk overrides', () => {
    const w = parseWorkout(
      JSON.stringify({ config: { rounds: 'x' }, overrides: { w1: 120, hack: 5, r1: 'no', w9: 60 } }),
    )
    expect(w).toEqual({ config: { rounds: 3, work: 180, rest: 60, ready: 10 }, overrides: { w1: 120 } })
  })
})

describe('parseVolume', () => {
  it('defaults to full volume for missing or junk values', () => {
    expect(parseVolume(null)).toBe(1)
    expect(parseVolume('loud')).toBe(1)
  })

  it('snaps to tenths and keeps it audible', () => {
    expect(parseVolume('0.44')).toBe(0.4)
    expect(parseVolume('0')).toBe(0.1)
    expect(parseVolume('3')).toBe(1)
  })
})

describe('time helpers', () => {
  it('formats m:ss', () => {
    expect(formatClock(0)).toBe('0:00')
    expect(formatClock(65)).toBe('1:05')
    expect(formatClock(1200)).toBe('20:00')
  })

  it('rounds remaining ms up to whole seconds', () => {
    expect(displaySeconds(10_000)).toBe(10)
    expect(displaySeconds(9_001)).toBe(10)
    expect(displaySeconds(1)).toBe(1)
    expect(displaySeconds(0)).toBe(0)
    expect(displaySeconds(-50)).toBe(0)
  })
})
