// A chess game's record: every position so far, for the draw by repetition and for taking a move back.

import type { Position } from './board'
import { outcome, type Outcome } from './moves'

export interface ChessGame {
  /** Every position of the game, the current one last. */
  readonly line: readonly Position[]
  /** Where in `line` each of the child's moves started, for taking it back. */
  readonly turns: readonly number[]
}

export const startChessGame = (start: Position): ChessGame => ({ line: [start], turns: [] })

export const currentPosition = (game: ChessGame): Position => game.line[game.line.length - 1]!

/** Adds the position after a move; a move of the child's is one take-back can return before. */
export const addPosition = (game: ChessGame, pos: Position, childMove: boolean): ChessGame => ({
  line: [...game.line, pos],
  turns: childMove ? [...game.turns, game.line.length - 1] : game.turns,
})

/** Goes back to before the child's last move, with the reply to it; unchanged if there is none. */
export function takeBack(game: ChessGame): ChessGame {
  const start = game.turns[game.turns.length - 1]
  return start === undefined ? game : { line: game.line.slice(0, start + 1), turns: game.turns.slice(0, -1) }
}

export const gameOutcome = (game: ChessGame): Outcome => outcome(currentPosition(game), game.line.slice(0, -1))
