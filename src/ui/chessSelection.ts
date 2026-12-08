// How taps on the chess board turn into a move (docs/IMPLEMENTATION.md §4). Pure, so it is tested without a page.

import type { Position, Square } from '../chess/board'
import { inCheck, type Move } from '../chess/moves'

export type ChessOops = 'chess.oops.notYours' | 'chess.oops.notYours.black' | 'oops.noMoves' | 'chess.oops.check'

export interface ChessTap {
  /** The piece now picked up, or null. */
  selected: Square | null
  /** The move made: one, or a pawn's four promotions for the child to choose from. */
  moves?: Move[]
  oops?: ChessOops
}

/** The squares the selected piece can go to. */
export const chessTargets = (legal: readonly Move[], selected: Square | null): Square[] =>
  selected === null ? [] : [...new Set(legal.filter((m) => m.from === selected).map((m) => m.to))]

export function tapChess(pos: Position, legal: readonly Move[], selected: Square | null, sq: Square): ChessTap {
  if (selected !== null) {
    const moves = legal.filter((m) => m.from === selected && m.to === sq)
    if (moves.length > 0) return { selected: null, moves }
    if (sq === selected) return { selected: null }
  }
  const piece = pos.board[sq]
  if (!piece) return { selected: null }
  if (piece.side !== pos.turn) return selected === null ? { selected: null, oops: pos.turn === 'white' ? 'chess.oops.notYours' : 'chess.oops.notYours.black' } : { selected: null }
  if (legal.some((m) => m.from === sq)) return { selected: sq }
  return { selected: null, oops: inCheck(pos) ? 'chess.oops.check' : 'oops.noMoves' }
}
