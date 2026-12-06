import { describe, expect, it } from 'vitest'
import { labels, lines } from '../i18n/en'
import { fromFen, opponent, parseSquare } from './board'
import { CHESS_LESSONS } from './lessonCatalog'
import { chessBoardAt, chessGoalReached, showsCoordinates } from './lessons'
import { applyMove, findMove, inCheck, legalMoves } from './moves'

describe('the chess lessons', () => {
  it('have unique ids and texts that exist', () => {
    expect(new Set(CHESS_LESSONS.map((l) => l.id)).size).toBe(CHESS_LESSONS.length)
    for (const lesson of CHESS_LESSONS) {
      expect(labels[lesson.title]).toBeTruthy()
      expect(labels[lesson.about]).toBeTruthy()
      for (const step of lesson.steps) {
        expect(lines[step.text]).toBeTruthy()
        if (step.task) expect(lines[step.task.hint]).toBeTruthy()
      }
    }
  })

  for (const lesson of CHESS_LESSONS) {
    it(`“${lesson.id}” shows a board at every step and every task can be done by white, but not by every move`, () => {
      lesson.steps.forEach((step, i) => {
        const pos = fromFen(chessBoardAt(lesson, i))
        for (const sq of step.highlight ?? []) expect(() => parseSquare(sq)).not.toThrow()
        // A glow points at the child's own pieces.
        for (const sq of step.glow ?? []) expect(pos.board[parseSquare(sq)]?.side, `step ${i + 1}, ${sq}`).toBe('white')
        // The side that just moved can't have left its king in check.
        expect(inCheck({ ...pos, turn: opponent(pos.turn) }), `step ${i + 1}`).toBe(false)
        if (!step.task) return
        expect(pos.turn, `step ${i + 1}`).toBe('white')
        const moves = legalMoves(pos)
        const reaching = moves.filter((m) => chessGoalReached(step.task!.goal, m, applyMove(pos, m)))
        expect(reaching.length, `step ${i + 1}`).toBeGreaterThan(0)
        if (step.task.goal.kind !== 'any') expect(reaching.length, `step ${i + 1}`).toBeLessThan(moves.length)
      })
    })
  }
})

describe('a chess lesson goal', () => {
  const met = (fen: string, name: string, goal: Parameters<typeof chessGoalReached>[0]) => {
    const pos = fromFen(fen)
    const move = findMove(pos, name)
    return chessGoalReached(goal, move, applyMove(pos, move))
  }

  it('tells en passant from a plain capture, and checkmate from stalemate', () => {
    expect(met('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0', 'e5xd6', { kind: 'enPassant' })).toBe(true)
    expect(met('4k3/8/8/3p4/4P3/8/8/4K3 w - - 0', 'e4xd5', { kind: 'enPassant' })).toBe(false)
    expect(met('k7/8/1K6/8/8/8/8/2Q5 w - - 0', 'c1-c8', { kind: 'mate' })).toBe(true)
    expect(met('k7/8/1K6/8/8/8/8/2Q5 w - - 0', 'c1-c7', { kind: 'mate' })).toBe(false)
  })
})

describe('the squares’ names on the board', () => {
  const lesson = CHESS_LESSONS.find((l) => l.coordinates)!

  it('show in the lesson that teaches them, and everywhere once it is done', () => {
    expect(showsCoordinates(CHESS_LESSONS, [])).toBe(false)
    expect(showsCoordinates(CHESS_LESSONS, ['rook', 'mate'], CHESS_LESSONS[0])).toBe(false)
    expect(showsCoordinates(CHESS_LESSONS, [], lesson)).toBe(true)
    expect(showsCoordinates(CHESS_LESSONS, [lesson.id])).toBe(true)
  })
})
