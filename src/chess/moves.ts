// Chess: move generation, applying a move and the game's result (docs/VISION.md §4.9).

import { backRow, colOf, forward, isLightSquare, onBoard, opponent, rowOf, squareAt, squareName, type Kind, type Piece, type Position, type Side, type Square } from './board'

export interface Move {
  from: Square
  to: Square
  /** The square of the piece captured: `to`, or for en passant the pawn beside it; null for none. */
  capture: Square | null
  /** What a pawn reaching the last rank becomes. */
  promotion?: Kind
  /** A king's two-square step, with the rook jumping over it. */
  castle?: 'short' | 'long'
}

/** Plies with no capture and no pawn moved after which the game is a draw: fifty moves each. */
export const DRAW_QUIET_PLIES = 100

const ROOK_LINES: readonly [number, number][] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
]
const BISHOP_LINES: readonly [number, number][] = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
]
const KING_STEPS = [...ROOK_LINES, ...BISHOP_LINES]
const KNIGHT_JUMPS: readonly [number, number][] = [
  [-2, -1],
  [-2, 1],
  [-1, -2],
  [-1, 2],
  [1, -2],
  [1, 2],
  [2, -1],
  [2, 1],
]
const PROMOTIONS: readonly Kind[] = ['queen', 'rook', 'bishop', 'knight']

/** Whether `by` attacks `sq`: a piece of theirs could capture there. */
export function attacked(pos: Position, sq: Square, by: Side): boolean {
  const r = rowOf(sq)
  const c = colOf(sq)
  const at = (row: number, col: number): Piece | null => (onBoard(row, col) ? pos.board[squareAt(row, col)]! : null)
  const is = (p: Piece | null, ...kinds: Kind[]) => p !== null && p.side === by && kinds.includes(p.kind)
  // A pawn attacks diagonally forward, so it stands one row behind the square, seen from its side.
  const pawnRow = r - forward(by)
  if (is(at(pawnRow, c - 1), 'pawn') || is(at(pawnRow, c + 1), 'pawn')) return true
  if (KNIGHT_JUMPS.some(([dr, dc]) => is(at(r + dr, c + dc), 'knight'))) return true
  if (KING_STEPS.some(([dr, dc]) => is(at(r + dr, c + dc), 'king'))) return true
  const slides = (lines: readonly [number, number][], ...kinds: Kind[]) =>
    lines.some(([dr, dc]) => {
      for (let row = r + dr, col = c + dc; onBoard(row, col); row += dr, col += dc) {
        const p = pos.board[squareAt(row, col)]
        if (p) return is(p, ...kinds)
      }
      return false
    })
  return slides(ROOK_LINES, 'rook', 'queen') || slides(BISHOP_LINES, 'bishop', 'queen')
}

export function kingSquare(pos: Position, side: Side): Square {
  const sq = pos.board.findIndex((p) => p?.side === side && p.kind === 'king')
  if (sq < 0) throw new Error(`No ${side} king`)
  return sq
}

export const inCheck = (pos: Position, side: Side = pos.turn): boolean => attacked(pos, kingSquare(pos, side), opponent(side))

/** Moves that follow how each piece moves, before checking that the mover's king is left safe. */
export function pseudoMoves(pos: Position): Move[] {
  const side = pos.turn
  const moves: Move[] = []
  const add = (from: Square, to: Square, capture: Square | null) => moves.push({ from, to, capture })
  pos.board.forEach((piece, from) => {
    if (!piece || piece.side !== side) return
    const r = rowOf(from)
    const c = colOf(from)
    // A step to an empty square or a capture of the other side; false where the piece must stop.
    const reach = (row: number, col: number): boolean => {
      if (!onBoard(row, col)) return false
      const to = squareAt(row, col)
      const there = pos.board[to]
      if (!there) {
        add(from, to, null)
        return true
      }
      if (there.side !== side) add(from, to, to)
      return false
    }
    const slide = (lines: readonly [number, number][]) => {
      for (const [dr, dc] of lines) for (let row = r + dr, col = c + dc; reach(row, col); row += dr, col += dc);
    }
    switch (piece.kind) {
      case 'pawn': {
        const dr = forward(side)
        const pawnMove = (to: Square, capture: Square | null) => {
          if (rowOf(to) === backRow(opponent(side))) for (const promotion of PROMOTIONS) moves.push({ from, to, capture, promotion })
          else add(from, to, capture)
        }
        const one = squareAt(r + dr, c)
        if (!pos.board[one]) {
          pawnMove(one, null)
          const two = squareAt(r + 2 * dr, c)
          if (r === backRow(side) + dr && !pos.board[two]) add(from, two, null)
        }
        for (const dc of [-1, 1]) {
          if (!onBoard(r + dr, c + dc)) continue
          const to = squareAt(r + dr, c + dc)
          const there = pos.board[to]
          if (there && there.side !== side) pawnMove(to, to)
          else if (to === pos.enPassant) add(from, to, squareAt(r, c + dc))
        }
        break
      }
      case 'knight':
        for (const [dr, dc] of KNIGHT_JUMPS) reach(r + dr, c + dc)
        break
      case 'bishop':
        slide(BISHOP_LINES)
        break
      case 'rook':
        slide(ROOK_LINES)
        break
      case 'queen':
        slide(KING_STEPS)
        break
      case 'king': {
        for (const [dr, dc] of KING_STEPS) reach(r + dr, c + dc)
        // Castling: the squares between king and rook empty, and the king not in, through or into check.
        const row = backRow(side)
        const enemy = opponent(side)
        const free = (...cols: number[]) => cols.every((col) => !pos.board[squareAt(row, col)])
        const safe = (...cols: number[]) => cols.every((col) => !attacked(pos, squareAt(row, col), enemy))
        if (from !== squareAt(row, 4)) break
        if (pos.castling[side].short && free(5, 6) && safe(4, 5, 6)) moves.push({ from, to: squareAt(row, 6), capture: null, castle: 'short' })
        if (pos.castling[side].long && free(1, 2, 3) && safe(4, 3, 2)) moves.push({ from, to: squareAt(row, 2), capture: null, castle: 'long' })
        break
      }
    }
  })
  return moves
}

export function legalMoves(pos: Position): Move[] {
  return pseudoMoves(pos).filter((move) => !inCheck(applyMove(pos, move), pos.turn))
}

export function applyMove(pos: Position, move: Move): Position {
  const board = pos.board.slice()
  const piece = board[move.from]
  if (!piece) throw new Error(`No piece on ${squareName(move.from)}`)
  const side = piece.side
  if (move.capture !== null) board[move.capture] = null
  board[move.from] = null
  board[move.to] = move.promotion ? { side, kind: move.promotion } : piece
  if (move.castle) {
    const row = backRow(side)
    const [rookFrom, rookTo] = move.castle === 'short' ? [7, 5] : [0, 3]
    board[squareAt(row, rookTo)] = board[squareAt(row, rookFrom)]!
    board[squareAt(row, rookFrom)] = null
  }
  // A king that moves gives up both ways; a rook that moves, or is taken, on its corner gives up its own.
  const castling = { white: { ...pos.castling.white }, black: { ...pos.castling.black } }
  if (piece.kind === 'king') castling[side] = { short: false, long: false }
  for (const s of ['white', 'black'] as const) {
    for (const sq of [move.from, move.to]) {
      if (sq === squareAt(backRow(s), 7)) castling[s].short = false
      if (sq === squareAt(backRow(s), 0)) castling[s].long = false
    }
  }
  // The skipped square counts only when an enemy pawn stands beside the landing square, so a
  // position repeats whether or not a pawn stepped two squares just before it.
  const double = piece.kind === 'pawn' && Math.abs(rowOf(move.to) - rowOf(move.from)) === 2
  const besides = [colOf(move.to) - 1, colOf(move.to) + 1].filter((col) => col >= 0 && col < 8)
  const capturable = double && besides.some((col) => {
    const p = board[squareAt(rowOf(move.to), col)]
    return p?.kind === 'pawn' && p.side !== side
  })
  return {
    board,
    turn: opponent(side),
    castling,
    enPassant: capturable ? (move.from + move.to) / 2 : null,
    quiet: piece.kind === 'pawn' || move.capture !== null ? 0 : pos.quiet + 1,
  }
}

/** Same pieces on the same squares, the same side to move, and the same castling and en passant rights. */
export function samePosition(a: Position, b: Position): boolean {
  return (
    a.turn === b.turn &&
    a.enPassant === b.enPassant &&
    a.castling.white.short === b.castling.white.short &&
    a.castling.white.long === b.castling.white.long &&
    a.castling.black.short === b.castling.black.short &&
    a.castling.black.long === b.castling.black.long &&
    a.board.every((p, sq) => (p === null ? b.board[sq] === null : b.board[sq]?.side === p.side && b.board[sq]?.kind === p.kind))
  )
}

/** Neither side can ever checkmate: kings alone, or with one minor piece, or bishops all on one colour of square. */
export function insufficientMaterial(pos: Position): boolean {
  const others = pos.board.flatMap((p, sq) => (p && p.kind !== 'king' ? [{ ...p, sq }] : []))
  if (others.some((p) => p.kind === 'pawn' || p.kind === 'rook' || p.kind === 'queen')) return false
  if (others.length <= 1) return true
  return others.every((p) => p.kind === 'bishop' && isLightSquare(p.sq) === isLightSquare(others[0]!.sq))
}

export type DrawReason = 'stalemate' | 'material' | 'quiet' | 'repeat'
export type Outcome = { kind: 'playing' } | { kind: 'won'; winner: Side } | { kind: 'draw'; why: DrawReason }

/**
 * Checkmate wins; stalemate, too little material, fifty quiet moves each and a position's third
 * time draw. `earlier` holds the game's positions before `pos`, for the repetition.
 */
export function outcome(pos: Position, earlier: readonly Position[] = []): Outcome {
  if (legalMoves(pos).length === 0) return inCheck(pos) ? { kind: 'won', winner: opponent(pos.turn) } : { kind: 'draw', why: 'stalemate' }
  if (insufficientMaterial(pos)) return { kind: 'draw', why: 'material' }
  if (pos.quiet >= DRAW_QUIET_PLIES) return { kind: 'draw', why: 'quiet' }
  if (earlier.filter((e) => samePosition(e, pos)).length >= 2) return { kind: 'draw', why: 'repeat' }
  return { kind: 'playing' }
}

const PROMOTION_LETTERS: Partial<Record<Kind, string>> = { queen: 'Q', rook: 'R', bishop: 'B', knight: 'N' }

/** A move written with its squares, as in `e2-e4`, `e4xd5` or `e7-e8=Q`. */
export function moveName(move: Move): string {
  const promotion = move.promotion ? `=${PROMOTION_LETTERS[move.promotion]}` : ''
  return `${squareName(move.from)}${move.capture === null ? '-' : 'x'}${squareName(move.to)}${promotion}`
}

export function findMove(pos: Position, name: string): Move {
  const found = legalMoves(pos).find((m) => moveName(m) === name)
  if (!found) throw new Error(`Not a legal move here: ${name}`)
  return found
}

export const sameMove = (a: Move, b: Move): boolean => a.from === b.from && a.to === b.to && a.promotion === b.promotion
