import { describe, expect, it } from 'vitest'
import { oneAnswer } from './answer'

describe('a question’s buttons', () => {
  it('take the first tap among them and no other', () => {
    const taps: string[] = []
    const answer = oneAnswer()
    const yes = answer(() => taps.push('yes'))
    const no = answer(() => taps.push('no'))
    yes()
    yes()
    no()
    expect(taps).toEqual(['yes'])
  })

  it('take no tap once the question no longer stands', () => {
    let standing = false
    const taps: string[] = []
    const yes = oneAnswer(() => standing)(() => taps.push('yes'))
    yes()
    standing = true
    yes()
    expect(taps).toEqual(['yes'])
  })
})
