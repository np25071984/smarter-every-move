import { describe, expect, it } from 'vitest'
import { fromFen, parseSquare, startPosition } from './board'
import { helpReason, suggestMove, warnMove } from './coach'
import { findMove, legalMoves, moveName } from './moves'

const reason = (fen: string, name: string) => {
  const pos = fromFen(fen)
  return helpReason(pos, findMove(pos, name))
}

describe('Pip’s chess warning', () => {
  // The pawn on e6 guards d5.
  const hanging = fromFen('4k3/8/4p3/8/8/8/8/3QK3 w - - 0')

  it('names the capture a move walks into', () => {
    const warning = warnMove(hanging, findMove(hanging, 'd1-d5'))
    expect(warning?.reply.from).toBe(parseSquare('e6'))
    expect(warning?.lost).toBe(parseSquare('d5'))
  })

  it('stays quiet for a safe move, an even trade and the opening', () => {
    expect(warnMove(hanging, findMove(hanging, 'd1-d2'))).toBeNull()
    const trade = fromFen('3rk3/8/8/8/8/8/8/3RK3 w - - 0')
    expect(warnMove(trade, findMove(trade, 'd1xd8'))).toBeNull()
    const start = startPosition()
    for (const move of legalMoves(start)) expect(warnMove(start, move), moveName(move)).toBeNull()
  })
})

describe('Pip’s chess help', () => {
  it('gives the reason a move is good', () => {
    expect(reason('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0', 'a1-a8')).toBe('mate')
    expect(reason('3rk3/8/8/8/8/8/8/3RK3 w - - 0', 'd1xd8')).toBe('capture')
    expect(reason('7k/P7/8/8/8/8/8/K7 w - - 0', 'a7-a8=Q')).toBe('promote')
    expect(reason('k7/8/8/8/8/8/8/K6R w - - 0', 'h1-h8')).toBe('check')
    // The pawn on d5 attacks the knight on e4; Ne4-f2 steps away.
    expect(reason('4k3/8/8/3p4/4N3/8/8/4K3 w - - 0', 'e4-f2')).toBe('rescue')
    expect(reason(startPositionFen, 'g1-f3')).toBe('develop')
    expect(reason(startPositionFen, 'e2-e4')).toBe('safe')
    // Qd1-d5 is taken by the pawn and wins nothing back.
    expect(reason('4k3/8/4p3/8/8/8/8/3QK3 w - - 0', 'd1-d5')).toBe('least')
  })

  it('suggests a move that keeps the queen', () => {
    const suggestion = suggestMove(fromFen('4k3/8/4p3/8/8/8/8/3QK3 w - - 0'))!
    expect(moveName(suggestion.move)).not.toBe('d1-d5')
  })
})

const startPositionFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0'
