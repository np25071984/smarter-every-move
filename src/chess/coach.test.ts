import { describe, expect, it } from 'vitest'
import { fromFen, parseSquare, startPosition } from './board'
import { helpReason, standing, suggestMove, warnMove } from './coach'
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
    // Missing the free rook on a8, or leaving the rook on a1 to the bishop as it already was, gives nothing new away.
    const missed = fromFen('r3k3/8/8/8/8/8/1b5P/R3K3 w - - 0')
    expect(warnMove(missed, findMove(missed, 'e1-d1'))).toBeNull()
    // The rook on a1 is lost to the bishop on e5 already; Ng1-f3, traded for the other bishop and taken back by g2, adds nothing.
    const hangs = fromFen('4k3/8/8/4b2b/8/8/6P1/R3K1N1 w - - 0')
    expect(warnMove(hangs, findMove(hangs, 'g1-f3'))).toBeNull()
  })

  it('weighs a move against passing, where the opponent may capture or stand still', () => {
    // The pawn on h2 is lost to the bishop on d6 whatever white does: passing keeps no more than having no pawn.
    const lost = standing(fromFen('r3k3/8/3b4/8/8/8/7P/4K3 w - - 0'))!
    expect(Math.abs(lost - standing(fromFen('r3k3/8/3b4/8/8/8/8/4K3 w - - 0'))!)).toBeLessThan(50)
    // A quiet knight check that forks king and rook is no capture: passing doesn't count it, so a queen hung still warns.
    const fork = fromFen('4k3/8/8/8/8/2n5/8/R3K2Q w - - 0')
    expect(warnMove(fork, findMove(fork, 'h1-h5'))).toBeNull()
    expect(warnMove(fork, findMove(fork, 'h1-e4'))?.lost).toBe(parseSquare('e4'))
    expect(standing(fromFen('4r1k1/8/8/8/8/8/8/4K3 w - - 0'))).toBeNull()
  })

  it('warns when a move takes the guard from a piece', () => {
    // The pawn on c3 guards the knight on d4 from the rook on d8.
    const guarded = fromFen('3rk3/8/8/8/3N4/2P5/8/4K3 w - - 0')
    expect(warnMove(guarded, findMove(guarded, 'c3-c4'))?.lost).toBe(parseSquare('d4'))
    expect(warnMove(guarded, findMove(guarded, 'e1-e2'))).toBeNull()
    // With a pawn on b5 to take c4, the knight is still the piece c3-c4 gives away.
    const both = fromFen('3rk3/8/8/1p6/3N4/2P5/8/4K3 w - - 0')
    expect(warnMove(both, findMove(both, 'c3-c4'))?.lost).toBe(parseSquare('d4'))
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
    // The knight on f3 may be taken by the bishop, and the pawn on g2 takes back.
    expect(reason('4k3/8/8/8/8/8/1b4P1/1N2K3 w - - 0', 'b1-c3')).not.toBe('trade')
    expect(reason('4k3/8/8/7b/8/8/6P1/4K1N1 w - - 0', 'g1-f3')).toBe('trade')
    // Ng5 next to an old capture (…Nxe4) is no trade.
    expect(reason('r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0', 'f3-g5')).not.toBe('trade')
    // A knight promotion is no new queen.
    expect(reason('4k3/1P6/8/8/8/8/8/K7 w - - 0', 'b7-b8=N')).not.toBe('promote')
    // Blocking elsewhere rescues nothing: only the piece that was attacked is rescued by moving.
    expect(reason('4k3/8/8/3p4/4N3/8/P7/4K3 w - - 0', 'a2-a3')).not.toBe('rescue')
    // Stepping out of check is no rescue.
    expect(reason('4r1k1/8/8/8/8/8/8/4K3 w - - 0', 'e1-d1')).not.toBe('rescue')
  })

  it('suggests the move that loses least when every move loses something', () => {
    // The knight on d3 checks the king and attacks the queen: the king must step away and the queen falls.
    expect(suggestMove(fromFen('k7/8/8/8/8/3n4/1Q6/4K3 w - - 0'))?.reason).toBe('least')
  })

  it('suggests a move that keeps the queen', () => {
    const suggestion = suggestMove(fromFen('4k3/8/4p3/8/8/8/8/3QK3 w - - 0'))!
    expect(moveName(suggestion.move)).not.toBe('d1-d5')
  })
})

const startPositionFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0'
