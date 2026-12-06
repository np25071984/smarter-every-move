// A game's record: every position so far, for the draw by repetition and for taking a move back (docs/SPEC.md §1, §3).

import type { Position, Side } from './board'
import { drawOfferDue, outcome, type Outcome } from './moves'

export interface GameRecord {
  /** Every position of the game, the current one last. */
  readonly line: readonly Position[]
  /** Where in `line` each of the child's moves started, for taking it back. */
  readonly turns: readonly number[]
}

/** The child's side in a practice game, from a roll in [0, 1): dark or light, each half the time. */
export const pickSide = (roll: number): Side => (roll < 0.5 ? 'dark' : 'light')

/** True when the only move so far is the opponent's, made because the child plays light. */
export const opponentOpened = (game: GameRecord): boolean => game.line.length === 2 && game.turns.length === 0

export const startGame = (start: Position): GameRecord => ({ line: [start], turns: [] })

export const currentPosition = (game: GameRecord): Position => game.line[game.line.length - 1]!

/** Adds the position after a move; a move of the child's is one take-back can return before. */
export const addPosition = (game: GameRecord, pos: Position, childMove: boolean): GameRecord => ({
  line: [...game.line, pos],
  turns: childMove ? [...game.turns, game.line.length - 1] : game.turns,
})

/** Goes back to before the child's last move, with the reply to it; unchanged if there is none. */
export function takeBack(game: GameRecord): GameRecord {
  const start = game.turns[game.turns.length - 1]
  return start === undefined ? game : { line: game.line.slice(0, start + 1), turns: game.turns.slice(0, -1) }
}

export const gameOutcome = (game: GameRecord): Outcome => outcome(currentPosition(game), game.line.slice(0, -1))

/**
 * What follows the opponent's move, the game going on: Pip's offer of a draw when it is due, which a
 * move the child picked during the reply waits for; else that move; else the child's turn.
 */
export const afterReply = (game: GameRecord, queued: boolean): 'offerDraw' | 'playQueued' | 'yourTurn' =>
  drawOfferDue(currentPosition(game)) ? 'offerDraw' : queued ? 'playQueued' : 'yourTurn'
