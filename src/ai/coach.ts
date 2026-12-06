// Pip watching the child's moves against a coached level: warns before a move that gives a piece away (docs/VISION.md §4.3).

import type { Position, Square } from '../rules/board'
import { applyMove, sameMove, type Move } from '../rules/moves'
import { COACH_MARGIN } from './levels'
import { scoreMoves } from './search'

export interface Warning {
  /** The opponent's capture in reply. */
  reply: Move
  /** The child's pieces it takes. */
  lost: readonly Square[]
}

/**
 * Searches the opponent's captures in reply to each move (depth 0 follows captures only). Warns when `move`
 * scores at least `COACH_MARGIN` below the best move, which only a capture in reply can cause.
 */
export function warnMove(pos: Position, move: Move): Warning | null {
  const scored = scoreMoves(pos, 0)
  const best = Math.max(...scored.map((s) => s.score))
  const mine = scored.find((s) => sameMove(s.move, move))
  if (!mine || mine.score > best - COACH_MARGIN) return null
  const replies = scoreMoves(applyMove(pos, move), 0).sort((a, b) => b.score - a.score)
  const reply = replies[0]?.move
  if (!reply || reply.captures.length === 0) return null
  return { reply, lost: reply.captures }
}
