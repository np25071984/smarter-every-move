// Pip watching the child's moves against a coached level: warns before a move that gives a piece away,
// and suggests a move with its reason when asked (docs/SPEC.md §3).

import { crownRow, rowOf, type Position, type Square } from '../rules/board'
import { applyMove, destination, mustCapture, sameMove, type Move } from '../rules/moves'
import { COACH_INTERRUPTIONS, COACH_MARGIN, HELP_DEPTH } from './levels'
import { evaluate, scoreMoves } from './search'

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

/** The child's moves Pip has stopped this game, counted once a turn, so retrying one mistake uses up one stop. */
export interface Stops {
  /** The turns with a stop. */
  count: number
  /** Whether this turn has a stop, so Pip may stop it again for free. */
  thisTurn: boolean
}

export const NO_STOPS: Stops = { count: 0, thisTurn: false }
/** Whether Pip may stop a move, with `limit` stops a game. */
export const mayStop = (stops: Stops, limit: number): boolean => stops.thisTurn || stops.count < limit
/** The stops after one more on this turn. */
export const addStop = <S extends Stops>(stops: S): S => (stops.thisTurn ? stops : { ...stops, count: stops.count + 1, thisTurn: true })
/** The stops once the child's move is played or taken back. */
export const nextTurn = (stops: Stops): Stops => ({ ...stops, thisTurn: false })

/** The warning Pip stops `move` with, while the game has had fewer than `COACH_INTERRUPTIONS` turns stopped. */
export const interruption = (pos: Position, move: Move, stops: Stops): Warning | null =>
  mayStop(stops, COACH_INTERRUPTIONS) ? warnMove(pos, move) : null

/**
 * Why a suggested move is good, each with one of Pip's lines:
 * `capture` takes a piece; `crown` makes a king; `rescue` moves out of a capture that was coming;
 * `forward` moves a man on with nothing to capture in reply; `safe` the same for a king;
 * `trade` lets a piece be taken but wins one back; `least` loses a piece where every move does, this one the least.
 */
export const HELP_REASONS = ['capture', 'crown', 'rescue', 'forward', 'safe', 'trade', 'least'] as const
export type HelpReason = (typeof HELP_REASONS)[number]

export interface Suggestion {
  move: Move
  reason: HelpReason
}

/**
 * The move Pip suggests: the best at `HELP_DEPTH` among the moves `warnMove` lets pass, so a sacrifice
 * that pays off later, which a child can't follow from the reason, is never suggested.
 */
export function suggestMove(pos: Position): Suggestion | null {
  const scored = scoreMoves(pos, HELP_DEPTH).sort((a, b) => b.score - a.score)
  const move = (scored.find((s) => !warnMove(pos, s.move)) ?? scored[0])?.move
  return move ? { move, reason: helpReason(pos, move) } : null
}

/** Why `move` is good. A piece lost in reply comes first, so Pip never praises a capture or a crowning that costs one. */
export function helpReason(pos: Position, move: Move): HelpReason {
  const after = applyMove(pos, move)
  const repliedTo = mustCapture(after)
  // What the captures in reply cost, net of any taken back, against the position now.
  if (repliedTo && scoreMoves(pos, 0).find((s) => sameMove(s.move, move))!.score <= evaluate(pos, pos.turn) - COACH_MARGIN) return 'least'
  if (move.captures.length > 0) return 'capture'
  if (repliedTo) return 'trade'
  const piece = pos.board[move.from]!
  if (!piece.king && rowOf(destination(move)) === crownRow(piece.side)) return 'crown'
  if (mustCapture({ ...pos, turn: after.turn })) return 'rescue'
  return piece.king ? 'safe' : 'forward'
}
