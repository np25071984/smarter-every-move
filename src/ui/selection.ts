// How taps on the board turn into a move (docs/IMPLEMENTATION.md §5). Pure, so it is tested without a page.

import type { Position, Square } from '../rules/board'
import type { Move } from '../rules/moves'

export interface Selection {
  from: Square | null
  /** Landing squares tapped so far, for a capture of several jumps. */
  path: Square[]
}

export const NO_SELECTION: Selection = { from: null, path: [] }

export type Oops = 'oops.mustCapture' | 'oops.noMoves' | 'oops.notYours' | 'oops.notYours.light'

export interface TapResult {
  selection: Selection
  move?: Move
  oops?: Oops
  /** With `oops.mustCapture`, the pieces that can capture, to light up. */
  capturers?: Square[]
}

const startsWith = (path: Square[], prefix: Square[]): boolean => prefix.every((sq, i) => path[i] === sq)

/** The moves still open to the selection. */
export function candidates(legal: readonly Move[], sel: Selection): Move[] {
  return sel.from === null ? [] : legal.filter((m) => m.from === sel.from && startsWith(m.path, sel.path))
}

/** The squares to tap next: the following landing square of each open move. */
export function nextSquares(legal: readonly Move[], sel: Selection): Square[] {
  return [...new Set(candidates(legal, sel).map((m) => m.path[sel.path.length]!))]
}

export function tapSquare(pos: Position, legal: readonly Move[], sel: Selection, sq: Square): TapResult {
  const open = candidates(legal, sel)
  if (open.length > 0) {
    const step = sel.path.length
    const path = [...sel.path, sq]
    const following = open.filter((m) => m.path[step] === sq)
    if (following.length > 0) {
      const done = following.find((m) => m.path.length === path.length)
      if (done && following.length === 1) return { selection: NO_SELECTION, move: done }
      return { selection: { from: sel.from, path } }
    }
    // Tapping where a capture ends, skipping the squares between, is fine when only one move ends there.
    const ending = open.filter((m) => m.path[m.path.length - 1] === sq)
    if (ending.length === 1) return { selection: NO_SELECTION, move: ending[0]! }
    if (sel.path.length > 0) return { selection: sel }
  }
  const piece = pos.board[sq]
  if (!piece) return { selection: NO_SELECTION }
  if (piece.side !== pos.turn) return { selection: NO_SELECTION, oops: pos.turn === 'dark' ? 'oops.notYours' : 'oops.notYours.light' }
  if (legal.some((m) => m.from === sq)) return { selection: { from: sq, path: [] } }
  // Moves are all captures or all steps, so any capture means only captures are legal.
  if (legal.some((m) => m.captures.length > 0)) return { selection: NO_SELECTION, oops: 'oops.mustCapture', capturers: [...new Set(legal.map((m) => m.from))] }
  return { selection: NO_SELECTION, oops: 'oops.noMoves' }
}