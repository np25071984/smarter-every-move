import { describe, expect, it } from 'vitest'
import { HELP_REASONS } from '../ai/coach'
import { LEVELS } from '../ai/levels'
import { CHESS_LEVELS } from '../chess/levels'
import { childMoves, PUZZLES } from '../puzzles/puzzles'
import { isLineKey } from './text'
import { lines } from './en'

describe('Pip’s lines', () => {
  it('can each be spoken from one file: no placeholders and no emoji', () => {
    for (const [key, text] of Object.entries(lines)) {
      expect(text, key).not.toMatch(/[{}]/)
      expect(text, key).not.toMatch(/\p{Extended_Pictographic}/u)
    }
  })

  it('cover every opponent and every puzzle', () => {
    for (const level of LEVELS) {
      expect(isLineKey(`practice.thinking.${level.id}`)).toBe(true)
      expect(isLineKey(`practice.lost.${level.id}`)).toBe(true)
      expect(isLineKey(`practice.pick.${level.id}`)).toBe(true)
    }
    for (const level of LEVELS.slice(1)) expect(isLineKey(`practice.won.${level.id}`)).toBe(true)
    for (const level of LEVELS.filter((l) => l.coach)) expect(isLineKey(`practice.careful.${level.id}`)).toBe(true)
    for (const reason of HELP_REASONS) expect(isLineKey(`help.${reason}`), reason).toBe(true)
    for (const level of CHESS_LEVELS.filter((l) => l.coach)) expect(isLineKey(`practice.careful.${level.id}`)).toBe(true)
    for (const puzzle of PUZZLES) expect(isLineKey(`puzzle.goal.${puzzle.goal}.${childMoves(puzzle)}`), puzzle.id).toBe(true)
  })
})
