// Chess lessons: Pip's steps, and the goals that check a child's move (docs/SPEC.md §2).

import type { LineKey, TextKey } from '../i18n/en'
import { parseSquare, type Position } from './board'
import { inCheck, outcome, type Move } from './moves'

export type ChessGoal =
  | { kind: 'any' }
  /** A piece lands on this square. */
  | { kind: 'reach'; square: string }
  | { kind: 'capture' }
  | { kind: 'check' }
  | { kind: 'mate' }
  | { kind: 'castle' }
  | { kind: 'enPassant' }
  | { kind: 'promote' }

export interface ChessStep {
  text: LineKey
  /** A position in FEN; a step without one shows the board around it (`chessBoardAt`). White is to move. */
  board?: string
  /** Squares that shine, to point at something. */
  highlight?: readonly string[]
  /** Pieces that glow once the squares have shone, to point at them next. */
  glow?: readonly string[]
  /** A step with a task waits for the child's move. */
  task?: { goal: ChessGoal; hint: LineKey }
}

export interface ChessLesson {
  id: string
  title: TextKey
  /** What the lesson teaches, in a few words, for the lesson list. */
  about: TextKey
  steps: readonly ChessStep[]
  /** The lesson that teaches the squares' names; once it is done, every chess board shows them. */
  coordinates?: true
}

export function chessGoalReached(goal: ChessGoal, move: Move, after: Position): boolean {
  switch (goal.kind) {
    case 'any':
      return true
    case 'reach':
      return move.to === parseSquare(goal.square)
    case 'capture':
      return move.capture !== null
    case 'check':
      return inCheck(after)
    case 'mate': {
      const result = outcome(after)
      return result.kind === 'won'
    }
    case 'castle':
      return move.castle !== undefined
    case 'enPassant':
      return move.capture !== null && move.capture !== move.to
    case 'promote':
      return move.promotion !== undefined
  }
}

/** Whether a chess board shows the squares' names: in the lesson that teaches them, and everywhere once it is done. */
export function showsCoordinates(lessons: readonly ChessLesson[], done: readonly string[], current?: ChessLesson): boolean {
  return !!current?.coordinates || lessons.some((l) => l.coordinates && done.includes(l.id))
}

/** The board a step shows: its own, else the last one set before it, else the first one after it. */
export function chessBoardAt(lesson: ChessLesson, step: number): string {
  for (let i = step; i >= 0; i--) {
    const board = lesson.steps[i]?.board
    if (board) return board
  }
  const ahead = lesson.steps.slice(step).find((s) => s.board)?.board
  if (!ahead) throw new Error(`Lesson ${lesson.id} has no board`)
  return ahead
}
