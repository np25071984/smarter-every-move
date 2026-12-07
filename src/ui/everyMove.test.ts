import { describe, expect, it } from 'vitest'
import { speaksAloud } from './everyMove'

describe('speaksAloud', () => {
  it('says a line that comes every move once a game', () => {
    expect(speaksAloud('practice.yourTurn', new Set())).toBe(true)
    expect(speaksAloud('practice.yourTurn', new Set(['practice.yourTurn']))).toBe(false)
    expect(speaksAloud('practice.thinking.fox', new Set(['practice.thinking.fox']))).toBe(false)
  })

  it('always says a line with news in it', () => {
    expect(speaksAloud('chess.check', new Set(['chess.check']))).toBe(true)
    expect(speaksAloud('practice.careful.sloth', new Set(['practice.careful.sloth']))).toBe(true)
    expect(speaksAloud('practice.lightFirst', new Set(['practice.lightFirst']))).toBe(true)
  })
})
