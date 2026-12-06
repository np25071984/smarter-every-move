// Searches random positions for puzzles not in the catalog and prints them as catalog entries, easiest first (docs/DEVELOPMENT.md, "Puzzles").
// Usage: npx tsx scripts/findCheckersPuzzles.ts [seed] [count]

import { seededRng, type Rng } from '../src/ai/rng'
import { scoreMoves } from '../src/ai/search'
import { countPieces, crownRow, fromDiagram, isPlayable, rowOf, toDiagram, type Piece, type Position } from '../src/rules/board'
import { applyMove, legalMoves, moveName, mustCapture, outcome, type Move } from '../src/rules/moves'
import { materialGain, PUZZLES, type PuzzleGoal } from '../src/puzzles/puzzles'

const seed = Number(process.argv[2] ?? 1)
const wanted = Number(process.argv[3] ?? 10)
/** The longest line, in the child's moves. */
const MAX_CHILD_MOVES = 3
/** How far the check that the key move is the only good one looks. */
const VERIFY_DEPTH = 6
/** How much better than the next move the key move must score: most of a man. */
const MARGIN = 80

function randomPosition(rng: Rng): Position {
  const board: (Piece | null)[] = new Array(64).fill(null)
  const place = (side: 'dark' | 'light', count: number) => {
    for (let placed = 0; placed < count; ) {
      const sq = Math.floor(rng() * 64)
      if (!isPlayable(sq) || board[sq]) continue
      const king = rng() < 0.12
      if (!king && rowOf(sq) === crownRow(side)) continue
      board[sq] = { side, king }
      placed++
    }
  }
  place('dark', 3 + Math.floor(rng() * 4))
  place('light', 3 + Math.floor(rng() * 4))
  return { board, turn: 'dark', quiet: 0 }
}

/**
 * Follows the key move while every light reply is forced, with dark's best move after each.
 * `early`: the gain already held after a reply, so for a `material` goal the last move only fills the line.
 */
function followLine(start: Position, key: Move): { moves: Move[]; end: Position; early: boolean } | null {
  let pos = applyMove(start, key)
  const moves = [key]
  let early = false
  for (let childMove = 1; ; childMove++) {
    if (outcome(pos).kind !== 'playing') return { moves, end: pos, early }
    if (materialGain(start, pos) > 0 && !mustCapture(pos)) return { moves, end: pos, early }
    const replies = legalMoves(pos)
    if (replies.length !== 1 || childMove >= MAX_CHILD_MOVES) return null
    moves.push(replies[0]!)
    pos = applyMove(pos, replies[0]!)
    if (materialGain(start, pos) > 0 && !mustCapture(pos)) early = true
    const best = scoreMoves(pos, 4).sort((a, b) => b.score - a.score)
    if (best.length === 0) return null
    moves.push(best[0]!.move)
    pos = applyMove(pos, best[0]!.move)
  }
}

function findPuzzle(pos: Position): { goal: PuzzleGoal; moves: Move[] } | null {
  // Start quiet: a capture to begin with is forced and gives the puzzle away.
  if (outcome(pos).kind !== 'playing' || mustCapture(pos)) return null
  if (mustCapture({ ...pos, turn: 'light' })) return null
  const scored = scoreMoves(pos, VERIFY_DEPTH).sort((a, b) => b.score - a.score)
  if (scored.length < 3) return null
  if (scored[0]!.score - scored[1]!.score < MARGIN) return null
  const line = followLine(pos, scored[0]!.move)
  if (!line) return null
  const result = outcome(line.end)
  if (result.kind === 'won' && result.winner === 'dark') return { goal: 'win', moves: line.moves }
  if (line.early || materialGain(pos, line.end) <= 0) return null
  // The gain must hold: light's best answer at depth 4 still leaves dark ahead.
  const answers = scoreMoves(line.end, 4)
  if (answers.length > 0 && Math.max(...answers.map((a) => a.score)) > -80) return null
  return { goal: 'material', moves: line.moves }
}

const rng = seededRng(seed)
const found: { easiness: number[]; entry: string }[] = []
const seen = new Set(PUZZLES.map((p) => p.board.join('/')))
for (let tries = 0; found.length < wanted && tries < 200_000; tries++) {
  const pos = randomPosition(rng)
  const puzzle = findPuzzle(pos)
  if (!puzzle || puzzle.moves.length < 3) continue
  const rows = toDiagram(pos)
  const key = rows.join('/')
  if (seen.has(key)) continue
  seen.add(key)
  const pieces = (['dark', 'light'] as const).map((side) => countPieces(pos, side))
  // Easiest first: a shorter line, then fewer pieces, then fewer kings.
  const easiness = [puzzle.moves.length, pieces.reduce((n, c) => n + c.men + c.kings, 0), pieces.reduce((n, c) => n + c.kings, 0)]
  fromDiagram(rows)
  found.push({
    easiness,
    entry: `  {\n    id: '',\n    goal: '${puzzle.goal}',\n    board: [\n${rows.map((r) => `      '${r}',`).join('\n')}\n    ],\n    solution: [${puzzle.moves.map((m) => `'${moveName(m)}'`).join(', ')}],\n  },`,
  })
  console.error(`found ${found.length} after ${tries + 1} tries`)
}
found.sort((a, b) => a.easiness.map((x, i) => x - b.easiness[i]!).find((d) => d !== 0) ?? 0)
console.log(found.map((f) => f.entry).join('\n'))
