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
      const { positions, moves } = chessSolutionLine(puzzle)
      expect(positions[0]!.turn).toBe('white')
      positions.forEach((pos, i) => {
        if (i > 0 && i < positions.length - 1 && i % 2 === 1) {
          expect(legalMoves(pos), `reply ${i}`).toHaveLength(1)
          expect(chessGoalMet(puzzle.goal, positions[0]!, moves.slice(0, i)), `position ${i}`).toBe(false)
        }
      })
      expect(chessGoalMet(puzzle.goal, positions[0]!, moves)).toBe(true)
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

    // `otherSolutions` looks two moves deep, as far as the finder's puzzles go.
    it(`${puzzle.id}: is at most two moves long`, () => expect(puzzle.solution.length).toBeLessThanOrEqual(3))
    if (puzzle.solution.length === 3) {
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
    return { start: pos, line: [findMove(pos, name)] }
  }

  it('counts a piece won only if black can’t win it back', () => {
    const free = after('4k3/8/8/3n4/8/8/8/3RK3 w - - 0', 'd1xd5')
    expect(chessGoalMet('material', free.start, free.line)).toBe(true)
    // The pawn on e6 takes the rook back: a knight for a rook is no gain.
    const guarded = after('4k3/8/4p3/3n4/8/8/8/3RK3 w - - 0', 'd1xd5')
    expect(chessGoalMet('material', guarded.start, guarded.line)).toBe(false)
  })

  it('counts no gain for a new queen, nor lets it hide a piece lost', () => {
    const promoted = after('4k3/P7/8/8/8/8/8/4K3 w - - 0', 'a7-a8=Q')
    expect(captured(promoted.start, promoted.line)).toBe(0)
    // Black takes the queen, then white queens again taking a rook: a rook for a queen is behind.
    const start = fromFen('r3k3/1P6/8/8/8/4K3/8/Q6q w - - 0')
    const pos1 = applyMove(start, findMove(start, 'a1-b1'))
    const pos2 = applyMove(pos1, findMove(pos1, 'h1xb1'))
    expect(captured(start, [findMove(start, 'a1-b1'), findMove(pos1, 'h1xb1'), findMove(pos2, 'b7xa8=Q')])).toBe(500 - 900)
    // A pawn queened and taken at once costs a pawn: b8=Q, Kxb8, then the knight takes the rook on d7.
    // The h-pawn keeps the end from a bare-knight draw, which no goal reaches.
    const sac = fromFen('k7/1P1r4/8/4N3/8/8/7P/4K3 w - - 0')
    const s1 = applyMove(sac, findMove(sac, 'b7-b8=Q'))
    const s2 = applyMove(s1, findMove(s1, 'a8xb8'))
    const line = [findMove(sac, 'b7-b8=Q'), findMove(s1, 'a8xb8'), findMove(s2, 'e5xd7')]
    expect(captured(sac, line)).toBe(500 - 100)
    expect(chessGoalMet('material', sac, line)).toBe(true)
  })

  it('counts a queen black makes against white', () => {
    // Black queens while the knight takes the rook: a rook won, a queen made, behind.
    const start = fromFen('7k/8/8/3r4/8/4N3/p7/4K3 w - - 0')
    const s1 = applyMove(start, findMove(start, 'e1-e2'))
    const s2 = applyMove(s1, findMove(s1, 'a2-a1=Q'))
    const line = [findMove(start, 'e1-e2'), findMove(s1, 'a2-a1=Q'), findMove(s2, 'e3xd5')]
    expect(captured(start, line)).toBe(500 - 800)
    expect(chessGoalMet('material', start, line)).toBe(false)
    // Taken at once, the new queen nets white the pawn it was.
    const r = fromFen('7k/8/8/8/8/8/p7/1R2K3 w - - 0')
    const r1 = applyMove(r, findMove(r, 'e1-e2'))
    const r2 = applyMove(r1, findMove(r1, 'a2-a1=Q'))
    expect(captured(r, [findMove(r, 'e1-e2'), findMove(r1, 'a2-a1=Q'), findMove(r2, 'b1xa1')])).toBe(100)
  })
})
