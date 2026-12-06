import { describe, expect, it } from 'vitest'
import { isLineKey } from '../i18n/text'
import { fromFen } from './board'
import { applyMove, findMove, legalMoves, moveName, sameMove } from './moves'
import { captured, chessChildMoves, CHESS_PUZZLES, chessGoalMet, chessSolutionLine, judgeChessMove, otherSolutions } from './puzzles'

describe('the chess puzzles', () => {
  it('have unique ids and boards', () => {
    expect(new Set(CHESS_PUZZLES.map((p) => p.id)).size).toBe(CHESS_PUZZLES.length)
    expect(new Set(CHESS_PUZZLES.map((p) => p.board)).size).toBe(CHESS_PUZZLES.length)
  })

  it('each have a line that names their goal', () => {
    for (const p of CHESS_PUZZLES) expect(isLineKey(`chess.puzzle.goal.${p.goal}.${chessChildMoves(p)}`), p.id).toBe(true)
  })

  for (const puzzle of CHESS_PUZZLES) {
    it(`${puzzle.id}: the solution is legal, every reply forced, and only its end reaches the goal`, () => {
      expect(puzzle.solution.length % 2).toBe(1)
      const { positions } = chessSolutionLine(puzzle)
      expect(positions[0]!.turn).toBe('white')
      positions.forEach((pos, i) => {
        if (i > 0 && i < positions.length - 1 && i % 2 === 1) {
          expect(legalMoves(pos), `reply ${i}`).toHaveLength(1)
          expect(chessGoalMet(puzzle.goal, positions[0]!, pos), `position ${i}`).toBe(false)
        }
      })
      expect(chessGoalMet(puzzle.goal, positions[0]!, positions[positions.length - 1]!)).toBe(true)
    })

    it(`${puzzle.id}: accepts the solution and refuses every other first move`, () => {
      const { positions, moves } = chessSolutionLine(puzzle)
      for (let step = 0; step * 2 < moves.length; step++) {
        expect(judgeChessMove(puzzle, step, moves[step * 2]!).kind).toBe(step * 2 === moves.length - 1 ? 'solved' : 'continue')
      }
      for (const other of legalMoves(positions[0]!).filter((m) => !sameMove(m, moves[0]!))) {
        expect(judgeChessMove(puzzle, 0, other).kind).toBe('wrong')
      }
    })

    if (puzzle.solution.length > 1) {
      it(`${puzzle.id}: no other first move reaches the goal whatever black replies`, () => {
        const { positions, moves } = chessSolutionLine(puzzle)
        expect(otherSolutions(puzzle.goal, positions[0]!, moves[0]!).map(moveName)).toEqual([])
      })
    }
  }
})

describe('a chess puzzle goal', () => {
  const after = (fen: string, name: string) => {
    const pos = fromFen(fen)
    return { start: pos, end: applyMove(pos, findMove(pos, name)) }
  }

  it('counts a piece won only if black can’t win it back', () => {
    const free = after('4k3/8/8/3n4/8/8/8/3RK3 w - - 0', 'd1xd5')
    expect(chessGoalMet('material', free.start, free.end)).toBe(true)
    // The pawn on e6 takes the rook back: a knight for a rook is no gain.
    const guarded = after('4k3/8/4p3/3n4/8/8/8/3RK3 w - - 0', 'd1xd5')
    expect(chessGoalMet('material', guarded.start, guarded.end)).toBe(false)
  })

  it('counts no gain for a new queen, nor lets it hide a piece lost', () => {
    const promoted = after('4k3/P7/8/8/8/8/8/4K3 w - - 0', 'a7-a8=Q')
    expect(captured(promoted.start, promoted.end)).toBe(0)
    // White lost a rook and took a knight while queening: behind, not ahead.
    expect(captured(fromFen('1n2k3/P7/8/8/8/8/8/R3K3 w - - 0'), fromFen('1Q2k3/8/8/8/8/8/8/4K3 b - - 0'))).toBe(300 - 500)
  })
})
