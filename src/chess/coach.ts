// Pip watching the child's chess moves against a coached level: warns before a move that gives a piece
// away, and suggests a move with its reason when asked (docs/VISION.md §4.9).

import { backRow, opponent, rowOf, type Position, type Square } from './board'
import { COACH_MARGIN, HELP_DEPTH, HELP_WINDOW } from './levels'
import { applyMove, inCheck, legalMoves, sameMove, type Move } from './moves'
import { evaluate, scoreMoves, WIN } from './search'

export interface Warning {
  /** The opponent's capture in reply. */
  reply: Move
  /** The child's piece it takes. */
  lost: Square
}

type Scored = { move: Move; score: number }[]

/** The squares the side not to move could capture on, were it its turn. */
function targets(pos: Position): Set<Square> {
  const flipped: Position = { ...pos, turn: opponent(pos.turn), enPassant: null }
  return new Set(legalMoves(flipped).flatMap((m) => (m.capture === null ? [] : [m.capture])))
}

/** Scores every move by following only the captures after it: how a piece is given away at once. */
const shallow = (pos: Position): Scored => scoreMoves(pos, 0)

/**
 * What the side to move would keep if it could pass. The opponent may then stand still or capture, as it
 * may after any move in `shallow`'s scores, so the two compare: a piece already lost costs this as much
 * as any move. Null when in check, where passing makes no sense.
 */
export function standing(pos: Position): number | null {
  if (inCheck(pos)) return null
  const flipped: Position = { ...pos, turn: opponent(pos.turn), enPassant: null }
  const gains = shallow(flipped)
    .filter((s) => s.move.capture !== null || s.move.promotion)
    .map((s) => s.score)
  return -Math.max(evaluate(flipped, flipped.turn), ...gains)
}

/**
 * Warns when `move` scores at least `COACH_MARGIN` below `standing`: the move itself gives something away,
 * by leaving a piece where it can be taken or by taking a guard from one. A piece already lost, or a better
 * move missed, is no warning: in chess no capture is forced. In check, the move is compared with the best.
 */
export function warnMove(pos: Position, move: Move, scored: Scored = shallow(pos), base: number | null = standing(pos)): Warning | null {
  const mine = scored.find((s) => sameMove(s.move, move))
  const limit = base ?? Math.max(...scored.map((s) => s.score))
  if (!mine || mine.score > limit - COACH_MARGIN) return null
  // Mark the capture the move made possible, else the best capture there is.
  const before = targets(pos)
  const captures = shallow(applyMove(pos, move))
    .filter((s) => s.move.capture !== null)
    .sort((a, b) => b.score - a.score)
  const reply = (captures.find((s) => s.move.capture === move.to || !before.has(s.move.capture!)) ?? captures[0])?.move
  return reply ? { reply, lost: reply.capture! } : null
}

/**
 * Why a suggested move is good, each with one of Pip's lines: `mate` ends the game; `least` loses a
 * piece where every move does, this one the least; `capture` takes a piece; `promote` makes a queen;
 * `trade` lets the moved piece be taken but wins one back; `check` attacks the king; `rescue` moves a
 * piece out of a capture; `develop` brings a knight or bishop off the back row; `safe` the rest.
 */
export const CHESS_HELP_REASONS = ['mate', 'least', 'capture', 'promote', 'trade', 'check', 'rescue', 'develop', 'safe'] as const
export type ChessHelpReason = (typeof CHESS_HELP_REASONS)[number]

export interface ChessSuggestion {
  move: Move
  reason: ChessHelpReason
}

/**
 * The best move at `HELP_DEPTH` among those `warnMove` lets pass, since a sacrifice can't be explained in a
 * line. Past `HELP_WINDOW` the deep scores are only bounds, so there the shallow scores pick instead,
 * among moves the deep search hasn't seen lose to a mate.
 */
export function suggestMove(pos: Position): ChessSuggestion | null {
  const deep = scoreMoves(pos, HELP_DEPTH, HELP_WINDOW).sort((a, b) => b.score - a.score)
  if (deep.length === 0) return null
  const scored = shallow(pos)
  const base = standing(pos)
  const passes = (s: { move: Move }) => !warnMove(pos, s.move, scored, base)
  const exact = deep.filter((s) => s.score > deep[0]!.score - HELP_WINDOW)
  const mated = deep.filter((s) => s.score < -WIN / 2)
  const rest = scored.filter((s) => !mated.some((m) => sameMove(m.move, s.move))).sort((a, b) => b.score - a.score)
  const move = (exact.find(passes) ?? rest.find(passes) ?? deep[0]!).move
  return { move, reason: helpReason(pos, move, scored) }
}

export function helpReason(pos: Position, move: Move, scored: Scored = shallow(pos)): ChessHelpReason {
  const after = applyMove(pos, move)
  const replies = legalMoves(after)
  if (replies.length === 0 && inCheck(after)) return 'mate'
  // What the captures in reply cost, net of any taken back, against the position now.
  if (scored.find((s) => sameMove(s.move, move))!.score <= evaluate(pos, pos.turn) - COACH_MARGIN) return 'least'
  if (move.capture !== null) return 'capture'
  if (move.promotion === 'queen') return 'promote'
  if (replies.some((m) => m.capture === move.to)) return 'trade'
  if (inCheck(after)) return 'check'
  // In check, the king's square counts as a target; stepping out of check is no rescue.
  if (!inCheck(pos) && targets(pos).has(move.from)) return 'rescue'
  const piece = pos.board[move.from]!
  if ((piece.kind === 'knight' || piece.kind === 'bishop') && rowOf(move.from) === backRow(piece.side)) return 'develop'
  return 'safe'
}
