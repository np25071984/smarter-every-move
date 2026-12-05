import { describe, expect, it } from 'vitest'
import { legalMoves, sameMove } from '../rules/moves'
import { goalReached, judgeMove, PUZZLES, solutionLine } from './puzzles'

describe('the puzzles', () => {
  it('have unique ids', () => {
    expect(new Set(PUZZLES.map((p) => p.id)).size).toBe(PUZZLES.length)
  })

  for (const puzzle of PUZZLES) {
    it(`${puzzle.id}: the solution is legal, every reply forced, and only its end reaches the goal`, () => {
      expect(puzzle.solution.length % 2).toBe(1)
      const { positions } = solutionLine(puzzle)
      positions.forEach((pos, i) => {
        if (i > 0 && i < positions.length - 1 && i % 2 === 1) expect(legalMoves(pos), `reply ${i}`).toHaveLength(1)
        if (i < positions.length - 1) expect(goalReached(puzzle, positions[0]!, pos), `position ${i}`).toBe(false)
      })
      expect(goalReached(puzzle, positions[0]!, positions[positions.length - 1]!)).toBe(true)
    })

    it(`${puzzle.id}: accepts the solution and refuses another first move`, () => {
      const { positions, moves } = solutionLine(puzzle)
      for (let step = 0; step * 2 < moves.length; step++) {
        const verdict = judgeMove(puzzle, step, moves[step * 2]!)
        expect(verdict.kind).toBe(step * 2 === moves.length - 1 ? 'solved' : 'continue')
      }
      const other = legalMoves(positions[0]!).find((m) => !sameMove(m, moves[0]!))
      if (other) expect(judgeMove(puzzle, 0, other).kind).toBe('wrong')
    })
  }
})
