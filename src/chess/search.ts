// The chess AI: a short search that scores every move, then the same weighted draw as checkers (docs/IMPLEMENTATION.md §8).

import { pickMove } from '../ai/search'
import type { Rng } from '../ai/rng'
import { backRow, colOf, rowOf, type Position, type Side } from './board'
import { CAPTURE_EXTENSION, CENTRE_VALUE, PAWN_ADVANCE_VALUE, PIECE_VALUES, type ChessLevel } from './levels'
import { applyMove, DRAW_QUIET_PLIES, inCheck, insufficientMaterial, legalMoves, pseudoMoves, type Move } from './moves'

/** A checkmate's score, less the plies to it. */
export const WIN = 100_000

/** The position's value for `side`, from material, minor pieces near the centre and pawns advanced. */
export function evaluate(pos: Position, side: Side): number {
  let score = 0
  pos.board.forEach((p, sq) => {
    if (!p) return
    let value = PIECE_VALUES[p.kind]
    if (p.kind === 'knight' || p.kind === 'bishop') {
      const off = Math.max(Math.abs(rowOf(sq) - 3.5), Math.abs(colOf(sq) - 3.5))
      value += Math.round((3.5 - off) * CENTRE_VALUE)
    }
    if (p.kind === 'pawn') value += Math.abs(rowOf(sq) - backRow(p.side)) * PAWN_ADVANCE_VALUE
    score += p.side === side ? value : -value
  })
  return score
}

/** Captures first, the most valuable victim first and the cheapest attacker first, so alpha-beta cuts early. */
function ordered(pos: Position, moves: Move[]): Move[] {
  const gain = (m: Move) =>
    (m.capture === null ? 0 : 10 * PIECE_VALUES[pos.board[m.capture]!.kind] - PIECE_VALUES[pos.board[m.from]!.kind]) + (m.promotion ? PIECE_VALUES[m.promotion] : 0)
  return moves.map((m) => ({ m, g: gain(m) })).sort((a, b) => b.g - a.g).map((x) => x.m)
}

/**
 * Negamax with alpha-beta, from the view of the side to move. Past `depth`, only captures and promotions are searched,
 * and every reply to a check, so a mate at the edge is still seen. A move's legality is checked only
 * when it is reached, so moves after a cut-off cost nothing.
 */
function search(pos: Position, depth: number, alpha: number, beta: number, ply: number): number {
  if (insufficientMaterial(pos)) return 0
  const checked = inCheck(pos)
  // Mate comes before the fifty-move draw, as in `outcome`: a mate on the last quiet ply still wins.
  if (pos.quiet >= DRAW_QUIET_PLIES) return legalMoves(pos).length === 0 && checked ? -WIN + ply : 0
  const capturesOnly = depth <= 0 && !checked
  let best = -Infinity
  if (capturesOnly) {
    // Standing pat: the side to move need not capture, so the position is worth at least its value now.
    best = evaluate(pos, pos.turn)
    if (best >= beta || depth <= -CAPTURE_EXTENSION) return best
    if (best > alpha) alpha = best
  }
  let legal = false
  for (const move of ordered(pos, pseudoMoves(pos))) {
    // Promotions count with captures: a pawn queening just past the depth changes the game as much.
    if (capturesOnly && move.capture === null && !move.promotion) continue
    const next = applyMove(pos, move)
    if (inCheck(next, pos.turn)) continue
    legal = true
    const score = -search(next, depth - 1, -beta, -alpha, ply + 1)
    if (score > best) best = score
    if (score > alpha) alpha = score
    if (alpha >= beta) return best
  }
  if (!legal && !capturesOnly) return checked ? -WIN + ply : 0
  return best
}

export interface ScoredMove {
  move: Move
  score: number
}

/**
 * Every legal move with its score for the side to move. With `within`, a move more than that below
 * the best found so far scores only as an upper bound, which is all the weighted draw needs of it.
 */
export function scoreMoves(pos: Position, depth: number, within = Infinity): ScoredMove[] {
  let best = -Infinity
  return ordered(pos, legalMoves(pos)).map((move) => {
    const score = -search(applyMove(pos, move), depth, -Infinity, -(best - within), 1)
    if (score > best) best = score
    return { move, score }
  })
}

/** A move this far below the best is drawn e^-12 times as often, never in practice, so it needs no exact score. */
const SCORE_WINDOW = 12

export function chooseMove(pos: Position, level: ChessLevel, rng: Rng): Move {
  return pickMove(scoreMoves(pos, level.depth, SCORE_WINDOW * level.temperature), level.temperature, rng)
}
