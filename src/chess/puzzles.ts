// Chess puzzles: a position, a goal and the line that reaches it (docs/VISION.md §4.9).

import { fromFen, type Kind, type Position, type Side } from './board'
import { PIECE_VALUES } from './levels'
import { applyMove, findMove, legalMoves, outcome, sameMove, type Move } from './moves'
import { CHESS_PUZZLES } from './puzzleCatalog'
import { evaluate, scoreMoves } from './search'

/**
 * `mate`: black is checkmated at the end of the line.
 * `material`: white captures at least `PUZZLE_GAIN` more than it loses, and keeps it after black's best reply.
 * A promotion makes a new piece but wins none, so it adds nothing.
 */
export type ChessPuzzleGoal = 'mate' | 'material'

export interface ChessPuzzle {
  id: string
  goal: ChessPuzzleGoal
  /** FEN; white, the child, is to move. */
  board: string
  /** The child's moves and the forced replies, alternating, the child's first. */
  solution: readonly string[]
}

/**
 * How much a `material` puzzle must win, in hundredths of a pawn: two pawns, so a knight won keeps room for
 * the position bonuses `evaluate` adds to what black wins back.
 */
export const PUZZLE_GAIN = 200

export { CHESS_PUZZLES }

export const chessPuzzleById = (id: string): ChessPuzzle | undefined => CHESS_PUZZLES.find((p) => p.id === id)

export const chessChildMoves = (puzzle: ChessPuzzle): number => Math.ceil(puzzle.solution.length / 2)

/** The positions along the solution: index 0 is the start, index i the position after `solution[i - 1]`. */
export function chessSolutionLine(puzzle: ChessPuzzle): { positions: Position[]; moves: Move[] } {
  const positions = [fromFen(puzzle.board)]
  const moves: Move[] = []
  for (const name of puzzle.solution) {
    const move = findMove(positions[positions.length - 1]!, name)
    moves.push(move)
    positions.push(applyMove(positions[positions.length - 1]!, move))
  }
  return { positions, moves }
}

const KINDS = Object.keys(PIECE_VALUES) as Kind[]
const count = (pos: Position, side: Side, kind: Kind): number => pos.board.filter((p) => p?.side === side && p.kind === kind).length

/** What a side lost between two positions, by `PIECE_VALUES`. A pawn promoted is not lost, and its new piece not gained. */
function lost(start: Position, end: Position, side: Side): number {
  let value = 0
  let promoted = 0
  for (const kind of KINDS) {
    const change = count(start, side, kind) - count(end, side, kind)
    if (change > 0) value += change * PIECE_VALUES[kind]
    else if (kind !== 'pawn') promoted -= change
  }
  const pawnsGone = Math.max(0, count(start, side, 'pawn') - count(end, side, 'pawn'))
  return value - Math.min(promoted, pawnsGone) * PIECE_VALUES.pawn
}

/** What white captured between two positions less what it lost; a promotion gains nothing. */
export const captured = (start: Position, end: Position): number => lost(start, end, 'black') - lost(start, end, 'white')

/** Whether `end`, with black to move after the child's move, reaches the goal set at `start`. */
export function chessGoalMet(goal: ChessPuzzleGoal, start: Position, end: Position): boolean {
  const result = outcome(end)
  if (result.kind === 'won') return result.winner === 'white'
  if (goal === 'mate' || result.kind === 'draw') return false
  const gain = captured(start, end)
  if (gain < PUZZLE_GAIN) return false
  // Black's best reply, captures followed to the end, may win back only what the gain has to spare.
  const wonBack = evaluate(end, 'white') + Math.max(...scoreMoves(end, 0).map((s) => s.score))
  return gain - wonBack >= PUZZLE_GAIN
}

/**
 * The first moves, other than `key`, that reach the goal in two moves whatever black replies: a second
 * solution, which a two-move puzzle must not have, since only the solution's first move is accepted.
 */
export function otherSolutions(goal: ChessPuzzleGoal, start: Position, key: Move): Move[] {
  return legalMoves(start).filter((first) => {
    if (sameMove(first, key)) return false
    const after = applyMove(start, first)
    if (chessGoalMet(goal, start, after)) return true
    const replies = legalMoves(after)
    return replies.length > 0 && replies.every((reply) => {
      const next = applyMove(after, reply)
      return legalMoves(next).some((m) => chessGoalMet(goal, start, applyMove(next, m)))
    })
  })
}

export type ChessPuzzleVerdict = { kind: 'continue'; reply: Move } | { kind: 'solved' } | { kind: 'wrong' }

/**
 * Judges the child's move at step `step` (0 for their first move). The solution's move is right;
 * on the last move, any move that reaches the goal is right too.
 */
export function judgeChessMove(puzzle: ChessPuzzle, step: number, move: Move): ChessPuzzleVerdict {
  const { positions, moves } = chessSolutionLine(puzzle)
  const index = step * 2
  const expected = moves[index]
  const lastChildMove = index >= moves.length - 2
  if (expected && sameMove(move, expected)) {
    const reply = moves[index + 1]
    return reply ? { kind: 'continue', reply } : { kind: 'solved' }
  }
  if (lastChildMove && chessGoalMet(puzzle.goal, positions[0]!, applyMove(positions[index]!, move))) return { kind: 'solved' }
  return { kind: 'wrong' }
}
