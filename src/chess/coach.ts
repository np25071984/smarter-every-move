// Pip watching the child's chess moves against a coached level: warns before a move that gives a piece
// away or passes up a free one, and suggests a move with its reason when asked (docs/SPEC.md §3).

import { backRow, opponent, rowOf, type Position, type Square } from './board'
import { COACH_INTERRUPTIONS, COACH_MARGIN, HELP_DEPTH, HELP_WINDOW, PIECE_VALUES } from './levels'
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

/** What the position offers before the child moves, worked out once for every move weighed against it. */
export interface Before {
  /** Every move, scored by `shallow`. */
  scored: Scored
  /** What passing keeps (`standing`); null in check. */
  base: number | null
  /** The opponent's captures and promotions, were it its turn, scored; null in check, where its turn would take the king. */
  earlier: Scored | null
  /** The opponent's score, were it its turn, standing still. */
  still: number
}

/** The opponent's captures and promotions in `pos`, where it is to move, scored, and its score standing still. */
function threats(pos: Position): { earlier: Scored; still: number } {
  return { earlier: shallow(pos).filter((s) => s.move.capture !== null || s.move.promotion), still: evaluate(pos, pos.turn) }
}

const passed = (pos: Position): Position => ({ ...pos, turn: opponent(pos.turn), enPassant: null })

/**
 * What the side to move would keep if it could pass. The opponent may then stand still or capture, as it
 * may after any move in `shallow`'s scores, so the two compare: a piece already lost costs this as much
 * as any move. Null when in check, where passing makes no sense.
 */
export const standing = (pos: Position): number | null => weigh(pos).base

const keeps = (earlier: Scored, still: number): number => -Math.max(still, ...earlier.map((s) => s.score))

export function weigh(pos: Position): Before {
  const scored = shallow(pos)
  if (inCheck(pos)) return { scored, base: null, earlier: null, still: evaluate(passed(pos), opponent(pos.turn)) }
  const { earlier, still } = threats(passed(pos))
  return { scored, base: keeps(earlier, still), earlier, still }
}

/**
 * Whether `move` scores at least `COACH_MARGIN` below `standing`: the move itself gives something away, by
 * leaving a piece where it can be taken or by taking a guard from one. A piece already lost, or a better
 * move missed, is not: in chess no capture is forced. In check, the move is compared with the best.
 */
function givesAway(move: Move, before: Before): boolean {
  const mine = before.scored.find((s) => sameMove(s.move, move))
  const limit = before.base ?? Math.max(...before.scored.map((s) => s.score))
  return !!mine && mine.score <= limit - COACH_MARGIN
}

/**
 * Warns before a move that gives something away (`givesAway`), naming the capture the move made worth the
 * most more: a new one counts from standing still, one whose guard the move took from what it was worth
 * before. In check there is no before to measure from, so Pip warns only when taking the piece just moved
 * wins the opponent `COACH_MARGIN` or more, net of what it loses taking back (`wonByCapture`). No capture to name means the loss is something no mark can show, such
 * as a pawn let through to queen, so no warning; Help still keeps away from such a move (`suggestMove`).
 */
export function warnMove(pos: Position, move: Move, before: Before = weigh(pos)): Warning | null {
  if (!givesAway(move, before)) return null
  const after = applyMove(pos, move)
  const earlier = before.earlier
  if (earlier === null) {
    const reply = legalMoves(after).find((m) => m.capture === move.to && wonByCapture(after, m) >= COACH_MARGIN)
    return reply ? { reply, lost: move.to } : null
  }
  const worthBefore = (m: Move) => earlier.find((s) => sameMove(s.move, m))?.score ?? before.still
  const best = shallow(after)
    .filter((s) => s.move.capture !== null)
    .map((s) => ({ move: s.move, rise: s.score - Math.max(worthBefore(s.move), before.still) }))
    .sort((a, b) => b.rise - a.rise)[0]
  return best && best.rise > 0 ? { reply: best.move, lost: best.move.capture! } : null
}

/**
 * Whether `move`, a quiet one, passes up a capture the opponent can't take back at once and that scores
 * `COACH_MARGIN` or more above it, so a move that mates or saves a bigger piece passes in silence.
 */
export function missesCapture(pos: Position, move: Move, before: Before = weigh(pos)): boolean {
  if (move.capture !== null) return false
  const mine = before.scored.find((s) => sameMove(s.move, move))
  if (!mine) return false
  return before.scored.some((s) => s.move.capture !== null && s.score >= mine.score + COACH_MARGIN && !takenBack(pos, s.move))
}

/** Why Pip stops the child's move: it gives a piece away (`warnMove`), or it passes up a free one (`missesCapture`). */
export type Interruption = { kind: 'careful'; warning: Warning } | { kind: 'missed' }

/** What has stopped the child's moves this game. */
export interface Interrupted {
  /** How often Pip has stopped a move; at `COACH_INTERRUPTIONS` it stops no more. */
  count: number
  /** Whether Pip has pointed out a free capture on this turn already, which it doesn't repeat. */
  missedThisTurn: boolean
}

/** Whether Pip stops `move` before it is played, and why: a piece given away comes first. */
export function interruption(pos: Position, move: Move, so: Interrupted): Interruption | null {
  if (so.count >= COACH_INTERRUPTIONS) return null
  const before = weigh(pos)
  const warning = warnMove(pos, move, before)
  if (warning) return { kind: 'careful', warning }
  return !so.missedThisTurn && missesCapture(pos, move, before) ? { kind: 'missed' } : null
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
 * The best move at `HELP_DEPTH` among those that give nothing away (`givesAway`), since a sacrifice can't
 * be explained in a line. Past `HELP_WINDOW` the deep scores are only bounds, so there the shallow scores
 * pick instead, among moves neither the deep search sees mated nor that allow a mate in one.
 */
export function suggestMove(pos: Position): ChessSuggestion | null {
  const deep = scoreMoves(pos, HELP_DEPTH, HELP_WINDOW).sort((a, b) => b.score - a.score)
  if (deep.length === 0) return null
  const before = weigh(pos)
  const passes = (s: { move: Move }) => !givesAway(s.move, before)
  const exact = deep.filter((s) => s.score > deep[0]!.score - HELP_WINDOW)
  // A deep bound below a mate's score is a mate found, bound or not.
  const mated = (m: Move) => deep.some((s) => sameMove(s.move, m) && s.score < -WIN / 2)
  const rest = [...before.scored].sort((a, b) => b.score - a.score).filter((s) => !mated(s.move))
  const move = (exact.find(passes) ?? rest.find((s) => passes(s) && !allowsMate(pos, s.move)) ?? deep[0]!).move
  return { move, reason: helpReason(pos, move, before.scored) }
}

/**
 * What `capture` wins its side: the piece taken (behind `to` for en passant) and any promotion, less the
 * piece then standing on `to`, the promoted one after a promotion, if it can be taken back.
 */
function wonByCapture(pos: Position, capture: Move): number {
  const capturer = PIECE_VALUES[pos.board[capture.from]!.kind]
  const promotion = capture.promotion ? PIECE_VALUES[capture.promotion] - capturer : 0
  const taken = PIECE_VALUES[pos.board[capture.capture!]!.kind] + promotion
  return taken - (takenBack(pos, capture) ? (capture.promotion ? PIECE_VALUES[capture.promotion] : capturer) : 0)
}

/** Whether the opponent can take back at once on the square `capture` lands on. */
const takenBack = (pos: Position, capture: Move): boolean => legalMoves(applyMove(pos, capture)).some((m) => m.capture === capture.to)

/** Whether the opponent can checkmate at once after `move`. */
export function allowsMate(pos: Position, move: Move): boolean {
  const after = applyMove(pos, move)
  return legalMoves(after).some((reply) => {
    const next = applyMove(after, reply)
    return inCheck(next) && legalMoves(next).length === 0
  })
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
