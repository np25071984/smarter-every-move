// Picks the AI's move: a short search that scores every move, then a weighted draw among them (docs/IMPLEMENTATION.md §2).

import { crownRow, opponent, rowOf, type Position, type Side } from '../rules/board'
import { applyMove, DRAW_QUIET_PLIES, legalMoves, type Move } from '../rules/moves'
import { ADVANCE_VALUE, BACK_ROW_VALUE, CAPTURE_EXTENSION, KING_VALUE, MAN_VALUE, type Level } from './levels'
import type { Rng } from './rng'

const WIN = 100_000

/** The position's value for `side`, from material and a little shape. */
export function evaluate(pos: Position, side: Side): number {
  let score = 0
  pos.board.forEach((p, sq) => {
    if (!p) return
    let value = p.king ? KING_VALUE : MAN_VALUE
    if (!p.king) {
      const home = crownRow(opponent(p.side))
      value += Math.abs(rowOf(sq) - home) * ADVANCE_VALUE
      if (rowOf(sq) === home) value += BACK_ROW_VALUE
    }
    score += p.side === side ? value : -value
  })
  return score
}

/** Negamax with alpha-beta, from the view of the side to move. Past `depth`, only captures are searched. */
function search(pos: Position, depth: number, alpha: number, beta: number, ply: number): number {
  const moves = legalMoves(pos)
  // A side that can't move has lost; a quicker win scores higher.
  if (moves.length === 0) return -WIN + ply
  if (pos.quiet >= DRAW_QUIET_PLIES) return 0
  const capturing = moves[0]!.captures.length > 0
  if (depth <= 0 && (!capturing || depth <= -CAPTURE_EXTENSION)) return evaluate(pos, pos.turn)
  let best = -Infinity
  for (const move of moves) {
    const score = -search(applyMove(pos, move), depth - 1, -beta, -alpha, ply + 1)
    if (score > best) best = score
    if (score > alpha) alpha = score
    if (alpha >= beta) break
  }
  return best
}

export interface ScoredMove {
  move: Move
  score: number
}

/** Every legal move with its exact score for the side to move. */
export function scoreMoves(pos: Position, depth: number): ScoredMove[] {
  return legalMoves(pos).map((move) => ({ move, score: -search(applyMove(pos, move), depth, -Infinity, Infinity, 1) }))
}

/**
 * Draws a move with weight e^((score − best) / temperature), so close moves are picked
 * almost as often as the best and blunders only now and then.
 */
export function pickMove<M = Move>(scored: readonly { move: M; score: number }[], temperature: number, rng: Rng): M {
  if (scored.length === 0) throw new Error('No move to pick')
  const best = Math.max(...scored.map((s) => s.score))
  const weights = scored.map((s) => (temperature <= 0 ? (s.score === best ? 1 : 0) : Math.exp((s.score - best) / temperature)))
  const total = weights.reduce((a, b) => a + b, 0)
  let r = rng() * total
  for (let i = 0; i < scored.length; i++) {
    r -= weights[i]!
    if (r < 0) return scored[i]!.move
  }
  return scored[scored.length - 1]!.move
}

export function chooseMove(pos: Position, level: Level, rng: Rng): Move {
  return pickMove(scoreMoves(pos, level.depth), level.temperature, rng)
}