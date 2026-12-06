import { describe, expect, it } from 'vitest'
import { answerTap, SETTLE_MS } from './lessonTap'

describe('a tap on a lesson board that takes no moves', () => {
  it('does nothing without a Next button', () => {
    expect(answerTap({ nextShown: false, pipFinished: true, shownForMs: 5000 })).toBe('nothing')
  })

  it('knocks while Pip speaks, or while Next has just appeared', () => {
    expect(answerTap({ nextShown: true, pipFinished: false, shownForMs: 5000 })).toBe('knock')
    expect(answerTap({ nextShown: true, pipFinished: true, shownForMs: SETTLE_MS - 1 })).toBe('knock')
  })

  it('goes on once Pip has finished and Next has settled', () => {
    expect(answerTap({ nextShown: true, pipFinished: true, shownForMs: SETTLE_MS })).toBe('goOn')
  })
})
