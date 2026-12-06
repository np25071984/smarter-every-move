// Lessons: Pip's steps, and the goals that check a child's move (docs/VISION.md §4.2).

import type { LineKey, TextKey } from '../i18n/en'
import { parseSquare, type Position } from '../rules/board'
import { destination, outcome, type Move } from '../rules/moves'

export type Goal =
  | { kind: 'any' }
  /** A piece lands on this square. */
  | { kind: 'reach'; square: string }
  /** The move captures at least this many pieces. */
  | { kind: 'capture'; count: number }
  /** A man is crowned. */
  | { kind: 'crown' }
  /** The other side is left without a move. */
  | { kind: 'win' }

export interface Step {
  text: LineKey
  /** A diagram (`fromDiagram`); a step without one shows the board around it (`boardAt`). */
  board?: readonly string[]
  /** Squares that shine, to point at something. */
  highlight?: readonly string[]
  /** A step with a task waits for the child's move; dark is to move. */
  task?: { goal: Goal; hint: LineKey }
}

export interface Lesson {
  id: string
  title: TextKey
  /** What the lesson teaches, in a few words, for the lesson list. */
  about: TextKey
  steps: readonly Step[]
}

export function goalReached(goal: Goal, before: Position, move: Move, after: Position): boolean {
  switch (goal.kind) {
    case 'any':
      return true
    case 'reach':
      return destination(move) === parseSquare(goal.square)
    case 'capture':
      return move.captures.length >= goal.count
    case 'crown':
      return before.board[move.from]?.king === false && after.board[destination(move)]?.king === true
    case 'win': {
      const result = outcome(after)
      return result.kind === 'won' && result.winner === before.turn
    }
  }
}

/** The board a step shows: its own, else the last one set before it, else the first one after it. */
export function boardAt(lesson: Lesson, step: number): readonly string[] {
  for (let i = step; i >= 0; i--) {
    const board = lesson.steps[i]?.board
    if (board) return board
  }
  const ahead = lesson.steps.slice(step).find((s) => s.board)?.board
  if (!ahead) throw new Error(`Lesson ${lesson.id} has no board`)
  return ahead
}