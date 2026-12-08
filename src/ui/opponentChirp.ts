// When Sleepy Sloth and Curious Fox chirp in a game (docs/SPEC.md §3).

import type { LevelId } from '../ai/levels'
import type { Chirp, Chirper } from './sounds'

/** The friends who chirp; Wise Owl plays for real and stays quiet. */
export const chirperOf = (level: LevelId): Chirper | null => (level === 'owl' ? null : level)

/** The opponent's replies in a game, counted from 1, among which its one "hmm" falls. */
export const HMM_REPLIES = [2, 3, 4] as const

/** Which of the opponent's replies starts with its "hmm", from a random number in [0, 1). */
export const hmmReply = (random: number): number => HMM_REPLIES[Math.floor(random * HMM_REPLIES.length)]!

export interface MoveFacts {
  byChild: boolean
  /** Pieces the move takes. */
  captures: number
  /** Whether it crowns a king, or in chess promotes a pawn. */
  crowns: boolean
  /** How the game stands after it. */
  outcome: 'playing' | 'childWins' | 'childLoses' | 'draw'
}

/** How a game's result stands for the child playing `side`; the same for checkers and chess. */
export function childOutcome<S extends string>(result: { kind: 'playing' } | { kind: 'draw' } | { kind: 'won'; winner: S }, side: S): MoveFacts['outcome'] {
  if (result.kind !== 'won') return result.kind
  return result.winner === side ? 'childWins' : 'childLoses'
}

/** The opponent's chirp after a move, if any: never one over the child's loss. */
export function moveChirp(move: MoveFacts): Chirp | null {
  if (move.outcome === 'childWins') return 'goodSport'
  if (move.outcome !== 'playing') return null
  if (move.byChild) return move.captures > 0 || move.crowns ? 'dismayed' : null
  return move.captures > 1 || move.crowns ? 'pleased' : null
}
