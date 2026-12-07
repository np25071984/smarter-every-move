import { describe, expect, it } from 'vitest'
import { lineLimitMs, speechStep } from './speechQueue'

describe('speechStep', () => {
  const ask = (playing: boolean, now = false, lines = 1, voiceOn = true) => speechStep({ playing, lines, voiceOn, now })

  it('starts a line at once when Pip is quiet', () => {
    expect(ask(false)).toBe('start')
  })

  it('lets a new line wait for the one playing instead of cutting it off', () => {
    expect(ask(true)).toBe('wait')
  })

  it('cuts in for a tap on Pip', () => {
    expect(ask(true, true)).toBe('start')
  })

  it('lets the line playing finish when there is nothing to say', () => {
    expect(ask(true, false, 0)).toBe('keep')
    expect(ask(true, false, 1, false)).toBe('keep')
  })

  it('stops when there is nothing to say and nothing to finish, or for a tap', () => {
    expect(ask(false, false, 0)).toBe('stop')
    expect(ask(false, false, 1, false)).toBe('stop')
    expect(ask(true, true, 1, false)).toBe('stop')
  })
})

describe('lineLimitMs', () => {
  it('gives a longer line more time, and a short one a few seconds', () => {
    expect(lineLimitMs('Your turn!')).toBeGreaterThanOrEqual(3000)
    expect(lineLimitMs('x'.repeat(120))).toBeGreaterThan(lineLimitMs('Your turn!') + 10000)
  })
})