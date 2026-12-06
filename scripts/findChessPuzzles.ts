// Searches random positions with few pieces for chess puzzles not in the catalog and prints them as
// catalog entries, easiest first (docs/DEVELOPMENT.md, "Puzzles").
// Usage: npx tsx scripts/findChessPuzzles.ts [seed] [count]

import { seededRng, type Rng } from '../src/ai/rng'
import { colOf, opponent, rowOf, toFen, type Kind, type Piece, type Position, type Side } from '../src/chess/board'
import { applyMove, inCheck, legalMoves, moveName, outcome, type Move } from '../src/chess/moves'
import { CHESS_PUZZLES, chessGoalMet, otherSolutions, type ChessPuzzleGoal } from '../src/chess/puzzles'

const seed = Number(process.argv[2] ?? 1)
const wanted = Number(process.argv[3] ?? 10)

const KINDS: Kind[] = ['queen', 'rook', 'rook', 'bishop', 'knight', 'pawn', 'pawn', 'pawn']

function randomPosition(rng: Rng): Position | null {
  const board: (Piece | null)[] = new Array(64).fill(null)
  const free = () => {
    for (;;) {
      const sq = Math.floor(rng() * 64)
      if (!board[sq]) return sq
    }
  }
  const kings = [free(), free()]
  if (Math.abs(rowOf(kings[0]!) - rowOf(kings[1]!)) <= 1 && Math.abs(colOf(kings[0]!) - colOf(kings[1]!)) <= 1) return null
  board[kings[0]!] = { side: 'white', kind: 'king' }
  board[kings[1]!] = { side: 'black', kind: 'king' }
  const place = (side: Side, count: number) => {
    for (let i = 0; i < count; i++) {
      const kind = KINDS[Math.floor(rng() * KINDS.length)]!
      const sq = free()
      if (kind === 'pawn' && (rowOf(sq) === 0 || rowOf(sq) === 7)) continue
      board[sq] = { side, kind }
    }
  }
  place('white', 1 + Math.floor(rng() * 3))
  place('black', Math.floor(rng() * 4))
  const pos: Position = { board, turn: 'white', castling: { white: { short: false, long: false }, black: { short: false, long: false } }, enPassant: null, quiet: 0 }
  // Neither king in check: black's would be illegal, white's makes the first move forced.
  if (inCheck(pos) || inCheck({ ...pos, turn: opponent(pos.turn) })) return null
  return pos
}

/** White's moves that reach `goal` after `before`, the line played so far from `start`, which ends at `pos`. */
const reaching = (goal: ChessPuzzleGoal, start: Position, before: Move[], pos: Position): Move[] => legalMoves(pos).filter((m) => chessGoalMet(goal, start, [...before, m]))

/** A one-move puzzle: exactly one move reaches the goal. */
function inOne(pos: Position, goal: ChessPuzzleGoal): Move[] | null {
  const moves = reaching(goal, pos, [], pos)
  return moves.length === 1 ? moves : null
}

/** A two-move puzzle: exactly one first move forces a single reply, after which the goal is in reach. */
function inTwo(pos: Position, goal: ChessPuzzleGoal): Move[] | null {
  const lines: Move[][] = []
  for (const key of legalMoves(pos)) {
    const after = applyMove(pos, key)
    if (outcome(after).kind !== 'playing') continue
    const replies = legalMoves(after)
    if (replies.length !== 1) continue
    const next = applyMove(after, replies[0]!)
    const finish = reaching(goal, pos, [key, replies[0]!], next)
    if (finish.length > 0) lines.push([key, replies[0]!, finish[0]!])
  }
  if (lines.length !== 1 || otherSolutions(goal, pos, lines[0]![0]!).length > 0) return null
  return lines[0]!
}

function findPuzzle(pos: Position): { goal: ChessPuzzleGoal; moves: Move[] } | null {
  if (outcome(pos).kind !== 'playing') return null
  // A goal in reach in one move makes any longer puzzle, or a puzzle of the other goal, a different one.
  const mate1 = reaching('mate', pos, [], pos)
  if (mate1.length > 0) return mate1.length === 1 ? { goal: 'mate', moves: mate1 } : null
  const material1 = inOne(pos, 'material')
  if (material1) return { goal: 'material', moves: material1 }
  if (reaching('material', pos, [], pos).length > 0) return null
  const mate2 = inTwo(pos, 'mate')
  if (mate2) return { goal: 'mate', moves: mate2 }
  const material2 = inTwo(pos, 'material')
  return material2 ? { goal: 'material', moves: material2 } : null
}

const rng = seededRng(seed)
const found: { easiness: number[]; entry: string }[] = []
const seen = new Set(CHESS_PUZZLES.map((p) => p.board))
for (let tries = 0; found.length < wanted && tries < 500_000; tries++) {
  const pos = randomPosition(rng)
  if (!pos) continue
  const puzzle = findPuzzle(pos)
  if (!puzzle) continue
  const fen = toFen(pos)
  if (seen.has(fen)) continue
  seen.add(fen)
  // Easiest first: fewer moves, then fewer pieces.
  const easiness = [puzzle.moves.length, pos.board.filter(Boolean).length]
  found.push({ easiness, entry: `  { id: '', goal: '${puzzle.goal}', board: '${fen}', solution: [${puzzle.moves.map((m) => `'${moveName(m)}'`).join(', ')}] },` })
  console.error(`found ${found.length} after ${tries + 1} tries`)
}
found.sort((a, b) => a.easiness.map((x, i) => x - b.easiness[i]!).find((d) => d !== 0) ?? 0)
console.log(found.map((f) => f.entry).join('\n'))
