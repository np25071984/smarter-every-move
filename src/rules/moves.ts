// English draughts: move generation, applying a move and the game's result (docs/VISION.md §4.1).

import { colOf, crownRow, forward, onBoard, opponent, parseSquare, rowOf, squareAt, squareName, type Piece, type Position, type Side, type Square } from './board'

export interface Move {
  from: Square
  /** Every square the piece lands on, in order; one for a step, one per jump for a capture. */
  path: Square[]
  /** The squares of the pieces captured, in the order they are jumped. */
  captures: Square[]
}

/** Plies with no capture and no man moved after which the game is a draw: forty moves each. */
export const DRAW_QUIET_PLIES = 80
/** Pip offers a draw at half that, on the one turn of the child's that reaches it. */
export const DRAW_OFFER_PLIES = 40
export const drawOfferDue = (pos: Position): boolean => pos.quiet === DRAW_OFFER_PLIES || pos.quiet === DRAW_OFFER_PLIES + 1

const DIAGONALS: readonly [number, number][] = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
]

const directions = (piece: Piece): readonly [number, number][] =>
  piece.king ? DIAGONALS : DIAGONALS.filter(([dr]) => dr === forward(piece.side))

export const destination = (move: Move): Square => move.path[move.path.length - 1]!

function stepsFrom(pos: Position, from: Square, piece: Piece): Move[] {
  const moves: Move[] = []
  for (const [dr, dc] of directions(piece)) {
    const r = rowOf(from) + dr
    const c = colOf(from) + dc
    if (onBoard(r, c) && !pos.board[squareAt(r, c)]) moves.push({ from, path: [squareAt(r, c)], captures: [] })
  }
  return moves
}

/** Every complete capture sequence of the piece on `from`: a capture must jump on while it can. */
function capturesFrom(pos: Position, from: Square, piece: Piece): Move[] {
  const moves: Move[] = []
  const walk = (at: Square, path: Square[], captures: Square[]): void => {
    let jumped = false
    // A man that reaches its crowning row by a capture is crowned and its move ends there.
    const crownedNow = !piece.king && path.length > 0 && rowOf(at) === crownRow(piece.side)
    if (!crownedNow) {
      for (const [dr, dc] of directions(piece)) {
        const mr = rowOf(at) + dr
        const mc = colOf(at) + dc
        const lr = mr + dr
        const lc = mc + dc
        if (!onBoard(lr, lc)) continue
        const over = squareAt(mr, mc)
        const land = squareAt(lr, lc)
        const victim = pos.board[over]
        if (!victim || victim.side === piece.side || captures.includes(over)) continue
        // The moving piece has left its starting square, so it may land there again.
        if (pos.board[land] && land !== from) continue
        jumped = true
        walk(land, [...path, land], [...captures, over])
      }
    }
    if (!jumped && path.length > 0) moves.push({ from, path, captures })
  }
  walk(from, [], [])
  return moves
}

/** The legal moves of the side to move. Capturing is compulsory, but any capture may be chosen. */
export function legalMoves(pos: Position): Move[] {
  const captures: Move[] = []
  const steps: Move[] = []
  pos.board.forEach((piece, sq) => {
    if (piece?.side !== pos.turn) return
    captures.push(...capturesFrom(pos, sq, piece))
    if (captures.length === 0) steps.push(...stepsFrom(pos, sq, piece))
  })
  return captures.length > 0 ? captures : steps
}

export const mustCapture = (pos: Position): boolean => legalMoves(pos).some((m) => m.captures.length > 0)

export function applyMove(pos: Position, move: Move): Position {
  const board = pos.board.slice()
  const piece = board[move.from]
  if (!piece) throw new Error(`No piece on ${squareName(move.from)}`)
  const to = destination(move)
  board[move.from] = null
  for (const sq of move.captures) board[sq] = null
  const crowned = !piece.king && rowOf(to) === crownRow(piece.side)
  board[to] = crowned ? { side: piece.side, king: true } : piece
  const progress = move.captures.length > 0 || !piece.king
  return { board, turn: opponent(pos.turn), quiet: progress ? 0 : pos.quiet + 1 }
}

/** A draw is `quiet` after forty quiet moves each, `repeat` when a position comes up for the third time. */
export type Outcome = { kind: 'playing' } | { kind: 'won'; winner: Side } | { kind: 'draw'; why: 'quiet' | 'repeat' }

/** Same pieces on the same squares, with the same side to move. */
export const samePosition = (a: Position, b: Position): boolean =>
  a.turn === b.turn && a.board.every((p, sq) => (p === null ? b.board[sq] === null : b.board[sq]?.side === p.side && b.board[sq]?.king === p.king))

/**
 * A side that cannot move loses, which includes having no pieces left. `earlier` holds the game's
 * positions before `pos`, for the draw when a position comes up for the third time.
 */
export function outcome(pos: Position, earlier: readonly Position[] = []): Outcome {
  if (legalMoves(pos).length === 0) return { kind: 'won', winner: opponent(pos.turn) }
  if (pos.quiet >= DRAW_QUIET_PLIES) return { kind: 'draw', why: 'quiet' }
  if (earlier.filter((e) => samePosition(e, pos)).length >= 2) return { kind: 'draw', why: 'repeat' }
  return { kind: 'playing' }
}

export function moveName(move: Move): string {
  const sep = move.captures.length > 0 ? 'x' : '-'
  return [move.from, ...move.path].map(squareName).join(sep)
}

/** Finds the legal move written as `c3-d4` or `c3xe5xc7`. */
export function findMove(pos: Position, name: string): Move {
  const squares = name.split(/[-x]/).map(parseSquare)
  const found = legalMoves(pos).find((m) => m.from === squares[0] && sameSquares(m.path, squares.slice(1)))
  if (!found) throw new Error(`Not a legal move here: ${name}`)
  return found
}

export const sameMove = (a: Move, b: Move): boolean => a.from === b.from && sameSquares(a.path, b.path)

const sameSquares = (a: Square[], b: Square[]): boolean => a.length === b.length && a.every((sq, i) => sq === b[i])