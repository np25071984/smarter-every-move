import { describe, expect, it } from 'vitest'
import { fromFen, parseSquare, startPosition } from '../chess/board'
import { legalMoves, moveName } from '../chess/moves'
import { chessTargets, tapChess } from './chessSelection'

const sq = parseSquare

describe('tapping the chess board', () => {
  const pos = startPosition()
  const legal = legalMoves(pos)

  it('picks up a piece and moves it to a tapped square', () => {
    const picked = tapChess(pos, legal, null, sq('g1'))
    expect(picked.selected).toBe(sq('g1'))
    expect(chessTargets(legal, picked.selected).sort()).toEqual([sq('f3'), sq('h3')].sort())
    expect(tapChess(pos, legal, sq('g1'), sq('f3')).moves!.map(moveName)).toEqual(['g1-f3'])
  })

  it('puts a piece down, or picks up another', () => {
    expect(tapChess(pos, legal, sq('g1'), sq('g1')).selected).toBeNull()
    expect(tapChess(pos, legal, sq('g1'), sq('e2')).selected).toBe(sq('e2'))
  })

  it('explains a tap that picks up nothing', () => {
    expect(tapChess(pos, legal, null, sq('e7')).oops).toBe('chess.oops.notYours')
    const black = fromFen('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b - - 0')
    expect(tapChess(black, legalMoves(black), null, sq('e4')).oops).toBe('chess.oops.notYours.black')
    expect(tapChess(pos, legal, null, sq('a1')).oops).toBe('oops.noMoves')
    expect(tapChess(pos, legal, null, sq('e4'))).toEqual({ selected: null })
    // In check from the rook on e8, the knight on b1 can't help.
    const checked = fromFen('4r1k1/8/8/8/8/8/8/1N2K3 w - - 0')
    expect(tapChess(checked, legalMoves(checked), null, sq('b1')).oops).toBe('chess.oops.check')
  })

  it('offers every promotion of a pawn on the last step', () => {
    const promoting = fromFen('8/4P3/8/8/8/8/8/k3K3 w - - 0')
    const moves = tapChess(promoting, legalMoves(promoting), sq('e7'), sq('e8')).moves!
    expect(moves.map((m) => m.promotion).sort()).toEqual(['bishop', 'knight', 'queen', 'rook'])
  })
})
