import { describe, expect, it } from 'vitest'
import { volumeGain } from './audio'

describe('volumeGain', () => {
  it('is full gain at 100% and stays audible at the bottom', () => {
    expect(volumeGain(1)).toBe(1)
    expect(volumeGain(0.1)).toBeGreaterThan(0.04)
    expect(volumeGain(0.5)).toBeLessThan(0.25)
  })
})
