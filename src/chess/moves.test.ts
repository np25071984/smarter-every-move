import { describe, expect, it } from 'vitest'
import { fromFen, parseSquare, START_FEN, startPosition, toFen, type Position } from './board'
import { applyMove, DRAW_QUIET_PLIES, findMove, inCheck, legalMoves, moveName, outcome } from './moves'

/** Counts the move sequences of `depth` plies: the standard check of a move generator against published counts. */
function perft(pos: Position, depth: number): number {
  if (depth === 0) return 1
  const moves = legalMoves(pos)
  if (depth === 1) return moves.length
  return moves.reduce((n, m) => n + perft(applyMove(pos, m), depth - 1), 0)
}

const play = (fen: string, ...names: string[]) => names.reduce((pos, name) => applyMove(pos, findMove(pos, name)), fromFen(fen))

describe('chess moves', () => {
  it('reads and writes positions', () => {
    expect(toFen(startPosition())).toBe(START_FEN)
    expect(() => fromFen('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNP w - - 0')).toThrow()
  })

  // Published perft counts for the standard test positions.
  const cases: [string, string, number[]][] = [
    ['the start', START_FEN, [20, 400, 8902]],
    ['Kiwipete', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039, 97862]],
    ['position 3', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238]],
    ['position 4', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]],
    ['position 5', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379]],
  ]
  for (const [name, fen, counts] of cases) {
    it(`counts every move sequence from ${name}`, () => {
      counts.forEach((count, i) => expect(perft(fromFen(fen), i + 1), `depth ${i + 1}`).toBe(count))
    }, 60_000)
  }

  it('castles, and loses the right when the king or rook moves', () => {
    const fen = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0'
    const castled = play(fen, 'e1-g1')
    expect(toFen(castled).split(' ')[0]).toBe('r3k2r/8/8/8/8/8/8/R4RK1')
    expect(castled.castling.white).toEqual({ short: false, long: false })
    expect(play(fen, 'a1-b1').castling.white).toEqual({ short: true, long: false })
    // Through an attacked square: a rook on f8 guards f1.
    expect(legalMoves(fromFen('5r2/8/8/8/8/8/8/4K2R w K - 0')).map(moveName)).not.toContain('e1-g1')
  })

  it('takes en passant only right after the double step', () => {
    const pos = play('4k3/3p4/8/4P3/8/8/8/4K3 b - - 0', 'd7-d5')
    expect(moveName(findMove(pos, 'e5xd6'))).toBe('e5xd6')
    const taken = applyMove(pos, findMove(pos, 'e5xd6'))
    expect(taken.board[parseSquare('d5')]).toBeNull()
    expect(legalMoves(play('4k3/3p4/8/4P3/8/8/8/4K3 b - - 0', 'd7-d5', 'e1-e2', 'e8-e7')).map(moveName)).not.toContain('e5xd6')
    // A double step with no pawn beside it leaves no en passant square, so the position can repeat.
    expect(play(START_FEN, 'e2-e4').enPassant).toBeNull()
  })

  it('keeps only castling and en passant rights the board allows', () => {
    expect(fromFen('4k3/8/8/8/8/8/8/4K3 w KQkq - 0').castling.white).toEqual({ short: false, long: false })
    expect(fromFen('4k3/8/8/8/8/8/4P3/4K3 w - e3 0').enPassant).toBeNull()
    expect(fromFen('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0').enPassant).toBe(parseSquare('d6'))
  })

  it('promotes to any piece', () => {
    const names = legalMoves(fromFen('8/4P3/8/8/8/8/8/k3K3 w - - 0')).map(moveName)
    expect(names).toEqual(expect.arrayContaining(['e7-e8=Q', 'e7-e8=R', 'e7-e8=B', 'e7-e8=N']))
  })

  it('ends the game', () => {
    // Fool's mate.
    const mate = play(START_FEN, 'f2-f3', 'e7-e5', 'g2-g4', 'd8-h4')
    expect(inCheck(mate)).toBe(true)
    expect(outcome(mate)).toEqual({ kind: 'won', winner: 'black' })
    expect(outcome(fromFen('7k/5Q2/6K1/8/8/8/8/8 b - - 0'))).toEqual({ kind: 'draw', why: 'stalemate' })
    expect(outcome(fromFen('7k/8/6K1/8/8/8/8/2B5 b - - 0'))).toEqual({ kind: 'draw', why: 'material' })
    expect(outcome(fromFen('7k/8/6K1/8/8/8/8/2B2B2 b - - 0'))).toEqual({ kind: 'playing' })
    expect(outcome({ ...fromFen('7k/8/6K1/8/8/8/8/R7 b - - 0'), quiet: DRAW_QUIET_PLIES })).toEqual({ kind: 'draw', why: 'quiet' })
  })

  it('draws when a position comes up for the third time', () => {
    const fen = '7k/8/6K1/8/8/8/8/R7 w - - 0'
    const line = [fromFen(fen)]
    for (const name of ['a1-a2', 'h8-g8', 'a2-a1', 'g8-h8', 'a1-a2', 'h8-g8', 'a2-a1', 'g8-h8']) line.push(applyMove(line[line.length - 1]!, findMove(line[line.length - 1]!, name)))
    expect(outcome(line[4]!, line.slice(0, 4)).kind).toBe('playing')
    expect(outcome(line[8]!, line.slice(0, 8))).toEqual({ kind: 'draw', why: 'repeat' })
  })
})
