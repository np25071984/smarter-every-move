// The chess opponents (docs/SPEC.md §3). Every number that sets how well the chess AI plays lives here.

import type { LevelId } from '../ai/levels'
import type { Kind } from './board'

export interface ChessLevel {
  id: LevelId
  /** Plies searched beyond the move being weighed; captures are followed further. */
  depth: number
  /** How freely it picks a worse move: a move a pawn worse than the best is chosen e^(-100 / temperature) times as often. */
  temperature: number
  /** Whether Pip warns the child before a move that gives a piece away or passes up a free one, and offers help. */
  coach: boolean
  /** Whether the child can take back a move. */
  takeBack: boolean
}

export const CHESS_LEVELS: readonly ChessLevel[] = [
  { id: 'sloth', depth: 0, temperature: 200, coach: true, takeBack: true },
  { id: 'fox', depth: 1, temperature: 70, coach: false, takeBack: true },
  { id: 'owl', depth: 2, temperature: 15, coach: false, takeBack: false },
]

export const chessLevelById = (id: LevelId): ChessLevel => CHESS_LEVELS.find((l) => l.id === id) ?? CHESS_LEVELS[0]!

/** What each piece is worth, in hundredths of a pawn. The king is never captured, so it counts nothing. */
export const PIECE_VALUES: Record<Kind, number> = { pawn: 100, knight: 300, bishop: 320, rook: 500, queen: 900, king: 0 }
/** Per step a knight or bishop stands nearer the centre, so they come out instead of waiting. */
export const CENTRE_VALUE = 6
/** Per row a pawn has advanced, so pawns march towards promotion. */
export const PAWN_ADVANCE_VALUE = 4
/** How much worse than the best move, in hundredths of a pawn, a move must score for Pip to warn: most of a pawn. */
export const COACH_MARGIN = 80
/** On how many of the child's turns Pip stops a move in a chess game, warnings and missed captures together, so the game stays the child's. */
export const COACH_INTERRUPTIONS = 3
/** How far Pip looks ahead to suggest a move when the child asks for help. */
export const HELP_DEPTH = 2
/** Moves scoring this far below the best are cut short when Pip looks for help, which keeps Help quick. */
export const HELP_WINDOW = 300
/** Captures past the search depth are followed at most this many plies further. */
export const CAPTURE_EXTENSION = 4
