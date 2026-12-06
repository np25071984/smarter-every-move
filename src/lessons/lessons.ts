// Lessons: Pip's steps, and the goals that check a child's move (docs/SPEC.md §2).

import type { LineKey, TextKey } from '../i18n/en'
import { isPlayable, parseSquare, type Position, type Square } from '../rules/board'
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

/** A square the child is asked to tap, before any move: an empty dark one, or a light one. */
export type Touch = 'emptyDark' | 'light'

export interface Step {
  text: LineKey
  /** A diagram (`fromDiagram`); a step without one shows the board around it (`boardAt`). */
  board?: readonly string[]
  /** Squares that shine, to point at something. */
  highlight?: readonly string[]
  /** Pieces that glow once the squares have shone, to point at them next. */
  glow?: readonly string[]
  /** A step with a task waits for the child's move; dark is to move. */
  task?: { goal: Goal; hint: LineKey }
  /** A step that asks for a tap on a square waits for it; the board takes no moves. */
  touch?: { want: Touch; hint: LineKey }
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

export function touchReached(want: Touch, pos: Position, sq: Square): boolean {
  return want === 'light' ? !isPlayable(sq) : isPlayable(sq) && pos.board[sq] === null
}

/** Where a step leads once answered or explained, in a lesson of `steps` steps: the next step, or the lesson's end. */
export const afterStep = (step: number, steps: number): 'next' | 'done' => (step < steps - 1 ? 'next' : 'done')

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