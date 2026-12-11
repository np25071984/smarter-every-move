import { describe, expect, it } from 'vitest'
import { fromFen, parseSquare, startPosition } from './board'
import { afterMove, allowsMate, exchange, helpReason, interruption, missedCaptures, missedStop, NO_INTERRUPTIONS, standing, suggestMove, warnMove } from './coach'
import { COACH_INTERRUPTIONS } from './levels'
import { applyMove, findMove, legalMoves, moveName } from './moves'

const reason = (fen: string, name: string) => {
  const pos = fromFen(fen)
  return helpReason(pos, findMove(pos, name))
}

describe('Pip’s chess warning', () => {
  it('counts the exchange on a capture’s square, each side taking back with its cheapest piece', () => {
    const exchangeAfter = (fen: string, name: string, reply: string) => {
      const after = applyMove(fromFen(fen), findMove(fromFen(fen), name))
      return exchange(after, findMove(after, reply))
    }
    // Knight for knight, the e4 pawn taking back.
    expect(exchangeAfter('4k3/8/5n2/8/4P3/2N5/8/4K3 w - - 0', 'c3-d5', 'f6xd5')).toBe(0)
    // A knight on a square no white piece guards.
    expect(exchangeAfter('4k3/8/5n2/8/8/2N5/8/4K3 w - - 0', 'c3-d5', 'f6xd5')).toBe(300)
    // The pawn takes the bishop and becomes a queen; the rook takes the queen back.
    expect(exchangeAfter('rn2kb1r/p3pppp/b2p4/1p1Q4/qN5P/B4PP1/P2pPK2/1R3B1R w kq - 0', 'a3-c1', 'd2xc1=Q')).toBe(220)
  })

  it('does not mark a capture that only trades, even when the move loses something further on', () => {
    // c5xb4 c3xb4 is pawn for pawn.
    const pawns = fromFen('2q1kbr1/3n1ppp/4p3/2pp4/1P3P1N/2P1P1nP/P1NP2PR/R1B1K3 w - - 0')
    expect(warnMove(pawns, findMove(pawns, 'd2-d3'))).toBeNull()
    // d6xe5 d4xe5 is pawn for pawn.
    const centre = fromFen('r1b1kbnr/3q1pp1/p1ppp3/1p5p/3PP3/QRN3P1/P1P1KP1P/2B2BNR w k - 1')
    expect(warnMove(centre, findMove(centre, 'e4-e5'))).toBeNull()
    // A capture that promotes wins the exchange, so it is still marked.
    const promotes = fromFen('rn2kb1r/p3pppp/b2p4/1p1Q4/qN5P/B4PP1/P2pPK2/1R3B1R w kq - 0')
    expect(warnMove(promotes, findMove(promotes, 'a3-c1'))?.lost).toBe(parseSquare('c1'))
  })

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

  it('weighs a move made in check without passing', () => {
    // The rook on e8 checks; the queen steps into the e-file at e5, where the rook takes it.
    const checked = fromFen('4r1k1/8/8/8/8/8/8/Q3K3 w - - 0')
    expect(warnMove(checked, findMove(checked, 'a1-e5'))?.lost).toBe(parseSquare('e5'))
    expect(suggestMove(checked)).not.toBeNull()
    // Blocking on e2 with the bishop, which the rook takes but the king takes back, is no free piece.
    const guarded = fromFen('4r1k1/8/8/8/8/8/8/2B1K3 w - - 0')
    expect(warnMove(guarded, findMove(guarded, 'c1-e3'))?.lost).toBe(parseSquare('e3'))
    const block = fromFen('4r1k1/8/8/8/8/8/8/3BK3 w - - 0')
    expect(warnMove(block, findMove(block, 'd1-e2'))).toBeNull()
    // The queen blocking on e2 is taken by the rook, and the knight takes back: a rook for a queen.
    const queen = fromFen('4r1k1/8/8/8/8/2Np4/8/3QK3 w - - 0')
    expect(warnMove(queen, findMove(queen, 'd1-e2'))?.lost).toBe(parseSquare('e2'))
    // The knight blocking on e2 is taken by the bishop and the queen takes back: an even trade.
    const knight = fromFen('4r1k1/8/8/7b/8/2N5/8/3QK3 w - - 0')
    expect(warnMove(knight, findMove(knight, 'c3-e2'))).toBeNull()
    // The bishop on e2 checks; blocking with c2-c4 lets the pawn on d4 take it en passant, landing on the empty c3.
    const passant = fromFen('7k/8/K7/8/3p4/8/2P1b3/8 w - - 0')
    expect(warnMove(passant, findMove(passant, 'c2-c4'))?.lost).toBe(parseSquare('c4'))
  })

  it('keeps Help away from a move that lets a pawn through, though no capture shows it', () => {
    // The rook on h1 guards a1 from the pawn on a2; stepping up to h2 lets it queen.
    const pos = fromFen('6k1/8/8/8/8/7K/p7/7R w - - 0')
    expect(warnMove(pos, findMove(pos, 'h1-h2'))).toBeNull()
    expect(moveName(suggestMove(pos)!.move)).not.toBe('h1-h2')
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

describe('Pip’s missed capture', () => {
  // The knight on a8 is free: the king on e8 can't reach it.
  const free = fromFen('n3k3/8/8/8/8/8/7P/R3K3 w - - 0')

  it('sees a quiet move pass up a piece that can’t be taken back', () => {
    expect(missedCaptures(free, findMove(free, 'e1-d1'))).not.toEqual([])
    expect(missedCaptures(free, findMove(free, 'h2-h3'))).not.toEqual([])
    expect(missedCaptures(free, findMove(free, 'a1xa8'))).toEqual([])
  })

  it('stays quiet for a piece taken back, a move that saves more, a mate and the opening', () => {
    // The king on b8 takes back on a8.
    const guarded = fromFen('rk6/8/8/8/8/8/8/R3K3 w - - 0')
    expect(missedCaptures(guarded, findMove(guarded, 'e1-e2'))).toEqual([])
    // The knight on c6 attacks the queen: Qd4-d3 saves it, and Rxh7 would lose it for a pawn.
    const queen = fromFen('4k3/1p5p/2n5/8/3Q4/8/8/4K2R w - - 0')
    expect(missedCaptures(queen, findMove(queen, 'd4-d3'))).toEqual([])
    // Ra1-a8 mates, so the free pawn on h3 can wait.
    const mate = fromFen('6k1/5ppp/8/8/8/7p/6P1/R5K1 w - - 0')
    expect(missedCaptures(mate, findMove(mate, 'a1-a8'))).toEqual([])
    const start = startPosition()
    for (const move of legalMoves(start)) expect(missedCaptures(start, move), moveName(move)).toEqual([])
  })

  it('stops a move for a piece given away first, a few times a game, and a missed capture once a piece', () => {
    // The pawn on e6 guards d5, and the knight on a8 is free.
    const both = fromFen('n3k3/8/4p3/8/8/8/8/R2QK3 w - - 0')
    const shown = { ...NO_INTERRUPTIONS, thisTurn: true, pointedOut: [parseSquare('a8')] }
    expect(interruption(both, findMove(both, 'd1-d5'), NO_INTERRUPTIONS)?.kind).toBe('careful')
    expect(interruption(both, findMove(both, 'd1-d2'), NO_INTERRUPTIONS)).toEqual({ kind: 'missed', free: [parseSquare('a8')] })
    expect(interruption(both, findMove(both, 'd1-d2'), shown)).toBeNull()
    expect(interruption(both, findMove(both, 'd1-d5'), shown)?.kind).toBe('careful')
    expect(interruption(both, findMove(both, 'd1-d5'), { ...NO_INTERRUPTIONS, count: COACH_INTERRUPTIONS })).toBeNull()
    // A turn already stopped may be stopped again, past the game's last stop.
    expect(interruption(both, findMove(both, 'd1-d5'), { ...NO_INTERRUPTIONS, count: COACH_INTERRUPTIONS, thisTurn: true })?.kind).toBe('careful')
    expect(interruption(both, findMove(both, 'a1xa8'), NO_INTERRUPTIONS)).toBeNull()
  })

  it('points out a free piece once while it stands still, playing the move again or another in silence', () => {
    const both = fromFen('n3k3/8/4p3/8/8/8/8/R2QK3 w - - 0')
    const a8 = parseSquare('a8')
    const shown = missedStop(NO_INTERRUPTIONS, [a8])
    expect(shown).toEqual({ count: 1, thisTurn: true, pointedOut: [a8] })
    expect(missedStop(shown, [a8])).toEqual(shown)
    expect(interruption(both, findMove(both, 'd1-d2'), shown)).toBeNull()
    expect(interruption(both, findMove(both, 'd1-d3'), shown)).toBeNull()
    // Next turn the knight is still on a8 and still free: Pip says nothing.
    const next = afterMove({ ...shown, thisTurn: false }, findMove(both, 'd1-d2'))
    expect(next.pointedOut).toEqual([a8])
    expect(interruption(both, findMove(both, 'd1-d3'), next)).toBeNull()
    // Once it moves or is taken, a piece on a8 is new.
    const knight = fromFen('n3k3/8/4p3/8/8/8/8/R2QK3 b - - 0')
    expect(afterMove(next, findMove(knight, 'a8-b6')).pointedOut).toEqual([])
    expect(afterMove(next, findMove(both, 'a1xa8')).pointedOut).toEqual([])
  })

  it('forgets a pointed-out square a castling rook leaves or a piece lands on', () => {
    const castles = fromFen('r3k2r/8/8/8/8/8/8/4K3 b kq - 0')
    const corners = { ...NO_INTERRUPTIONS, pointedOut: [parseSquare('h8'), parseSquare('a8')] }
    expect(afterMove(corners, findMove(castles, 'e8-g8')).pointedOut).toEqual([parseSquare('a8')])
    expect(afterMove(corners, findMove(castles, 'e8-c8')).pointedOut).toEqual([parseSquare('h8')])
    const empty = { ...NO_INTERRUPTIONS, pointedOut: [parseSquare('d5')] }
    const knight = fromFen('4k3/8/2n5/8/8/8/8/4K3 b - - 0')
    expect(afterMove(empty, findMove(knight, 'c6-d4')).pointedOut).toEqual([parseSquare('d5')])
    expect(afterMove(empty, findMove(knight, 'c6-e5')).pointedOut).toEqual([parseSquare('d5')])
    expect(afterMove({ ...NO_INTERRUPTIONS, pointedOut: [parseSquare('e5')] }, findMove(knight, 'c6-e5')).pointedOut).toEqual([])
  })

  it('does not point out a missed capture in check', () => {
    // The bishop on b4 gives check, and the knight on a2 can take it for free.
    const check = fromFen('4k3/7p/8/8/1b6/8/N6P/4K3 w - - 0')
    expect(missedCaptures(check, findMove(check, 'e1-f2'))).not.toEqual([])
    expect(interruption(check, findMove(check, 'e1-f2'), NO_INTERRUPTIONS)).toBeNull()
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

  it('sees a mate in one a move allows', () => {
    // The knight on e3 can block Ra1+ on d1 or f1, and from c2 it guards a1; from g4 it does neither.
    const pos = fromFen('r5k1/8/8/8/8/4N3/5PPP/6K1 w - - 0')
    expect(allowsMate(pos, findMove(pos, 'e3-g4'))).toBe(true)
    expect(allowsMate(pos, findMove(pos, 'h2-h3'))).toBe(false)
    expect(allowsMate(pos, findMove(pos, 'e3-c2'))).toBe(false)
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
