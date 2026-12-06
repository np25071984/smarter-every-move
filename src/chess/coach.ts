// Pip watching the child's chess moves against a coached level: warns before a move that gives a piece
// away, and suggests a move with its reason when asked (docs/VISION.md §4.9).

import { backRow, opponent, rowOf, type Position, type Square } from './board'
import { COACH_MARGIN, HELP_DEPTH, HELP_WINDOW } from './levels'
import { applyMove, inCheck, legalMoves, sameMove, type Move } from './moves'
import { evaluate, scoreMoves } from './search'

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
 * Warns when `move` scores at least `COACH_MARGIN` below the best move and lets the opponent take a piece
 * it could not take before. A piece already under attack, or a better move missed, is no warning: in chess
 * no capture is forced, so only what the move itself gives away counts.
 */
export function warnMove(pos: Position, move: Move, scored: Scored = shallow(pos)): Warning | null {
  const best = Math.max(...scored.map((s) => s.score))
  const mine = scored.find((s) => sameMove(s.move, move))
  if (!mine || mine.score > best - COACH_MARGIN) return null
  const before = targets(pos)
  const after = applyMove(pos, move)
  const reply = shallow(after)
    .sort((a, b) => b.score - a.score)
    .find((s) => s.move.capture !== null && (s.move.capture === move.to || !before.has(s.move.capture)))?.move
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

/** The best move at `HELP_DEPTH` among those `warnMove` lets pass, since a sacrifice can't be explained in a line. */
export function suggestMove(pos: Position): ChessSuggestion | null {
  const deep = scoreMoves(pos, HELP_DEPTH, HELP_WINDOW).sort((a, b) => b.score - a.score)
  const scored = shallow(pos)
  const move = (deep.find((s) => !warnMove(pos, s.move, scored)) ?? deep[0])?.move
  return move ? { move, reason: helpReason(pos, move, scored) } : null
}

export function helpReason(pos: Position, move: Move, scored: Scored = shallow(pos)): ChessHelpReason {
  const after = applyMove(pos, move)
  if (legalMoves(after).length === 0 && inCheck(after)) return 'mate'
  // What the captures in reply cost, net of any taken back, against the position now.
  if (scored.find((s) => sameMove(s.move, move))!.score <= evaluate(pos, pos.turn) - COACH_MARGIN) return 'least'
  if (move.capture !== null) return 'capture'
  if (move.promotion === 'queen') return 'promote'
  if (legalMoves(after).some((m) => m.capture === move.to)) return 'trade'
  if (inCheck(after)) return 'check'
  if (targets(pos).has(move.from)) return 'rescue'
  const piece = pos.board[move.from]!
  if ((piece.kind === 'knight' || piece.kind === 'bishop') && rowOf(move.from) === backRow(piece.side)) return 'develop'
  return 'safe'
}
