// Puzzles: a position, a goal and the line that reaches it (docs/VISION.md §4.4).

import { countPieces, fromDiagram, type Position } from '../rules/board'
import { applyMove, findMove, mustCapture, outcome, sameMove, type Move } from '../rules/moves'
import { PUZZLES } from './catalog'

/**
 * `win`: the other side has no move left at the end of the line.
 * `material`: the child ends the line with more pieces won than lost, and can't be captured back at once.
 */
export type PuzzleGoal = 'win' | 'material'

export interface Puzzle {
  id: string
  goal: PuzzleGoal
  /** Dark, the child, is to move. */
  board: readonly string[]
  /** The child's moves and the forced replies, alternating, the child's first. */
  solution: readonly string[]
}

export { PUZZLES }

export const puzzleById = (id: string): Puzzle | undefined => PUZZLES.find((p) => p.id === id)

export const childMoves = (puzzle: Puzzle): number => Math.ceil(puzzle.solution.length / 2)

/** The positions along the solution: index 0 is the start, index i the position after `solution[i - 1]`. */
export function solutionLine(puzzle: Puzzle): { positions: Position[]; moves: Move[] } {
  const positions = [fromDiagram(puzzle.board, 'dark')]
  const moves: Move[] = []
  for (const name of puzzle.solution) {
    const move = findMove(positions[positions.length - 1]!, name)
    moves.push(move)
    positions.push(applyMove(positions[positions.length - 1]!, move))
  }
  return { positions, moves }
}

/** Pieces won minus pieces lost by dark between two positions, kings counted as one. */
export function materialGain(from: Position, to: Position): number {
  const total = (pos: Position, side: 'dark' | 'light') => {
    const c = countPieces(pos, side)
    return c.men + c.kings
  }
  return total(from, 'light') - total(to, 'light') - (total(from, 'dark') - total(to, 'dark'))
}

export function goalReached(puzzle: Puzzle, start: Position, end: Position): boolean {
  if (puzzle.goal === 'win') {
    const result = outcome(end)
    return result.kind === 'won' && result.winner === 'dark'
  }
  return materialGain(start, end) > 0 && !mustCapture(end)
}

export type PuzzleVerdict = { kind: 'continue'; reply: Move } | { kind: 'solved' } | { kind: 'wrong' }

/**
 * Judges the child's move at step `step` (0 for their first move). The solution's move is right;
 * on the last move, any move that reaches the goal is right too.
 */
export function judgeMove(puzzle: Puzzle, step: number, move: Move): PuzzleVerdict {
  const { positions, moves } = solutionLine(puzzle)
  const index = step * 2
  const expected = moves[index]
  const lastChildMove = index >= moves.length - 2
  if (expected && sameMove(move, expected)) {
    const reply = moves[index + 1]
    return reply ? { kind: 'continue', reply } : { kind: 'solved' }
  }
  if (lastChildMove && goalReached(puzzle, positions[0]!, applyMove(positions[index]!, move))) return { kind: 'solved' }
  return { kind: 'wrong' }
}