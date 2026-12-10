// The practice opponents (docs/SPEC.md §3). Every number that sets how well the AI plays lives here.

export type LevelId = 'sloth' | 'fox' | 'owl'

export interface Level {
  id: LevelId
  /** Plies searched beyond the move being weighed; captures are always followed to the end. */
  depth: number
  /**
   * How freely it picks a worse move: a move one man worse than the best is chosen
   * e^(-100 / temperature) times as often. 0 always plays the best move.
   */
  temperature: number
  /** Whether Pip warns the child before a move that gives a piece away, and offers help. */
  coach: boolean
  /** Whether the child can take back a move. */
  takeBack: boolean
  /** Whether its pieces move slowly, so a child can follow every jump. */
  slowMoves: boolean
}

export const LEVELS: readonly Level[] = [
  { id: 'sloth', depth: 0, temperature: 160, coach: true, takeBack: true, slowMoves: true },
  { id: 'fox', depth: 0, temperature: 90, coach: false, takeBack: true, slowMoves: false },
  { id: 'owl', depth: 4, temperature: 8, coach: false, takeBack: false, slowMoves: false },
]

export const levelById = (id: LevelId): Level => LEVELS.find((l) => l.id === id) ?? LEVELS[0]!

/** Evaluation weights, in hundredths of a man. */
export const MAN_VALUE = 100
export const KING_VALUE = 150
/** Per row a man has advanced, so men march towards being crowned. */
export const ADVANCE_VALUE = 3
/** Per man left on its own back row, which keeps the other side from crowning. */
export const BACK_ROW_VALUE = 6
/** How much worse than the best move, in hundredths of a man, a move must score for Pip to warn: most of a man. */
export const COACH_MARGIN = 70
/** On how many of the child's turns Pip stops a move with a warning in a checkers game, so the game stays the child's. */
export const COACH_INTERRUPTIONS = 3
/** How far Pip looks ahead to suggest a move when the child asks for help. */
export const HELP_DEPTH = 4
/** Captures past the search depth are followed at most this many plies further. */
export const CAPTURE_EXTENSION = 8