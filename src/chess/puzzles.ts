// Chess puzzles: a position, a goal and the line that reaches it (docs/VISION.md §4.9).

import { fromFen, type Position } from './board'
import { PIECE_VALUES } from './levels'
import { applyMove, findMove, legalMoves, outcome, sameMove, type Move } from './moves'
import { CHESS_PUZZLES } from './puzzleCatalog'
import { evaluate, scoreMoves } from './search'

/**
 * `mate`: black is checkmated at the end of the line.
 * `material`: white captures at least `PUZZLE_GAIN` more than it loses, and keeps it after black's best reply
 * (`captured`).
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
 * How much a `material` puzzle must win, in hundredths of a pawn: a knight or bishop, less room for the
 * position bonuses `evaluate` adds to what black wins back. Not two pawns, or a knight taking a rook and
 * taken back would count.
 */
export const PUZZLE_GAIN = 250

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

/** The positions a line of moves passes through from `start`, `start` first. */
function walk(start: Position, line: readonly Move[]): Position[] {
  const positions = [start]
  for (const move of line) positions.push(applyMove(positions[positions.length - 1]!, move))
  return positions
}

/**
 * What white captured along `line` less what it lost, by `PIECE_VALUES`. White's promotion gains nothing,
 * since the goal is a piece won, and a piece it promoted is worth the pawn it was when taken. Black's
 * promotion costs white the new piece, less the pawn.
 */
export const captured = (start: Position, line: readonly Move[]): number => capturedAlong(line, walk(start, line))

function capturedAlong(line: readonly Move[], positions: readonly Position[]): number {
  const promoted = new Set<number>()
  return line.reduce((sum, move, i) => {
    const piece = move.capture === null ? null : positions[i]!.board[move.capture]
    const value = piece ? (promoted.has(move.capture!) ? PIECE_VALUES.pawn : PIECE_VALUES[piece.kind]) : 0
    if (move.capture !== null) promoted.delete(move.capture)
    const mover = positions[i]!.board[move.from]!.side
    if (move.promotion && mover === 'black') sum -= PIECE_VALUES[move.promotion] - PIECE_VALUES.pawn
    else if (promoted.delete(move.from) || move.promotion) promoted.add(move.to)
    return piece ? sum + (piece.side === 'white' ? -1 : 1) * value : sum
  }, 0)
}

/** Whether `line`, played from `start` and ending on the child's move, reaches the goal. */
export function chessGoalMet(goal: ChessPuzzleGoal, start: Position, line: readonly Move[]): boolean {
  const positions = walk(start, line)
  const end = positions[positions.length - 1]!
  const result = outcome(end)
  if (result.kind === 'won') return result.winner === 'white'
  if (goal === 'mate' || result.kind === 'draw') return false
  const gain = capturedAlong(line, positions)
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
    if (chessGoalMet(goal, start, [first])) return true
    const after = applyMove(start, first)
    const replies = legalMoves(after)
    return replies.length > 0 && replies.every((reply) => legalMoves(applyMove(after, reply)).some((m) => chessGoalMet(goal, start, [first, reply, m])))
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
  if (lastChildMove && chessGoalMet(puzzle.goal, positions[0]!, [...moves.slice(0, index), move])) return { kind: 'solved' }
  return { kind: 'wrong' }
}
