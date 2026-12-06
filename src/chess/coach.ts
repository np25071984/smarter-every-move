// Pip watching the child's chess moves against a coached level: warns before a move that gives a piece
// away, and suggests a move with its reason when asked (docs/VISION.md §4.9).

import { opponent, rowOf, backRow, type Position, type Square } from './board'
import { COACH_MARGIN, HELP_DEPTH } from './levels'
import { applyMove, inCheck, legalMoves, sameMove, type Move } from './moves'
import { evaluate, scoreMoves } from './search'

export interface Warning {
  /** The opponent's capture in reply. */
  reply: Move
  /** The child's piece it takes. */
  lost: Square
}

/** The opponent's best reply to `move`, scored by following captures only. */
function bestReply(pos: Position, move: Move): Move | null {
  return scoreMoves(applyMove(pos, move), 0).sort((a, b) => b.score - a.score)[0]?.move ?? null
}

/**
 * Warns when `move` scores at least `COACH_MARGIN` below the best move, searching the opponent's
 * captures in reply only, which is how a piece is given away at once.
 */
export function warnMove(pos: Position, move: Move): Warning | null {
  const scored = scoreMoves(pos, 0)
  const best = Math.max(...scored.map((s) => s.score))
  const mine = scored.find((s) => sameMove(s.move, move))
  if (!mine || mine.score > best - COACH_MARGIN) return null
  const reply = bestReply(pos, move)
  if (!reply || reply.capture === null) return null
  return { reply, lost: reply.capture }
}

/**
 * Why a suggested move is good, each with one of Pip's lines: `mate` ends the game; `least` loses a
 * piece where every move does, this one the least; `capture` takes a piece; `promote` makes a queen;
 * `trade` lets a piece be taken but wins one back; `check` attacks the king; `rescue` moves out of a
 * capture that was coming; `develop` brings a knight or bishop off the back row; `safe` the rest.
 */
export const CHESS_HELP_REASONS = ['mate', 'least', 'capture', 'promote', 'trade', 'check', 'rescue', 'develop', 'safe'] as const
export type ChessHelpReason = (typeof CHESS_HELP_REASONS)[number]

export interface ChessSuggestion {
  move: Move
  reason: ChessHelpReason
}

/** The best move at `HELP_DEPTH` among those `warnMove` lets pass, since a sacrifice can't be explained in a line. */
export function suggestMove(pos: Position): ChessSuggestion | null {
  const scored = scoreMoves(pos, HELP_DEPTH).sort((a, b) => b.score - a.score)
  const move = (scored.find((s) => !warnMove(pos, s.move)) ?? scored[0])?.move
  return move ? { move, reason: helpReason(pos, move) } : null
}

const capturesFor = (pos: Position): Move[] => legalMoves(pos).filter((m) => m.capture !== null)

export function helpReason(pos: Position, move: Move): ChessHelpReason {
  const after = applyMove(pos, move)
  const replies = legalMoves(after)
  if (replies.length === 0 && inCheck(after)) return 'mate'
  const takenBack = replies.some((m) => m.capture !== null)
  // What the captures in reply cost, net of any taken back, against the position now.
  if (takenBack && scoreMoves(pos, 0).find((s) => sameMove(s.move, move))!.score <= evaluate(pos, pos.turn) - COACH_MARGIN) return 'least'
  if (move.capture !== null) return 'capture'
  if (move.promotion) return 'promote'
  if (takenBack) return 'trade'
  if (inCheck(after)) return 'check'
  // A capture the opponent had, were it their move, that is gone now.
  if (capturesFor({ ...pos, turn: opponent(pos.turn), enPassant: null }).length > 0) return 'rescue'
  const piece = pos.board[move.from]!
  if ((piece.kind === 'knight' || piece.kind === 'bishop') && rowOf(move.from) === backRow(piece.side)) return 'develop'
  return 'safe'
}
