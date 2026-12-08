// The board, its squares and how positions are written down (docs/IMPLEMENTATION.md §3).

export type Side = 'dark' | 'light'

export interface Piece {
  side: Side
  king: boolean
}

/** A square is row * 8 + col; row 0 is the top of the board, light's back row. */
export type Square = number

export interface Position {
  /** 64 cells; only dark squares ever hold a piece. */
  board: (Piece | null)[]
  turn: Side
  /** Plies since the last capture or move of a man, for the draw rule. */
  quiet: number
}

export const rowOf = (sq: Square): number => Math.floor(sq / 8)
export const colOf = (sq: Square): number => sq % 8
export const squareAt = (row: number, col: number): Square => row * 8 + col
export const onBoard = (row: number, col: number): boolean => row >= 0 && row < 8 && col >= 0 && col < 8
export const isPlayable = (sq: Square): boolean => (rowOf(sq) + colOf(sq)) % 2 === 1
export const opponent = (side: Side): Side => (side === 'dark' ? 'light' : 'dark')

/** The row a side's men move towards: dark starts at the bottom and moves up. */
export const forward = (side: Side): number => (side === 'dark' ? -1 : 1)
export const crownRow = (side: Side): number => (side === 'dark' ? 0 : 7)

/** Algebraic name: files a–h left to right, ranks 1–8 bottom to top. */
export function squareName(sq: Square): string {
  return 'abcdefgh'[colOf(sq)]! + String(8 - rowOf(sq))
}

export function parseSquare(name: string): Square {
  const col = 'abcdefgh'.indexOf(name[0] ?? '')
  const rank = Number(name.slice(1))
  if (col < 0 || !Number.isInteger(rank) || rank < 1 || rank > 8) throw new Error(`Not a square: ${name}`)
  const sq = squareAt(8 - rank, col)
  if (!isPlayable(sq)) throw new Error(`Not a dark square: ${name}`)
  return sq
}

const PIECE_CHARS: Record<string, Piece> = {
  d: { side: 'dark', king: false },
  D: { side: 'dark', king: true },
  l: { side: 'light', king: false },
  L: { side: 'light', king: true },
}

/**
 * Reads a diagram: eight rows of eight characters, top row first.
 * `.` is empty, `d`/`D` a dark man/king, `l`/`L` a light man/king.
 */
export function fromDiagram(rows: readonly string[], turn: Side = 'dark'): Position {
  if (rows.length !== 8) throw new Error('A diagram has 8 rows')
  const board: (Piece | null)[] = []
  rows.forEach((line, row) => {
    if (line.length !== 8) throw new Error(`Diagram row ${row} needs 8 characters: "${line}"`)
    for (let col = 0; col < 8; col++) {
      const ch = line[col]!
      if (ch === '.') {
        board.push(null)
        continue
      }
      const piece = PIECE_CHARS[ch]
      if (!piece) throw new Error(`Unknown diagram character "${ch}"`)
      const sq = squareAt(row, col)
      if (!isPlayable(sq)) throw new Error(`A piece stands on a light square: ${squareName(sq)}`)
      if (!piece.king && row === crownRow(piece.side)) throw new Error(`A man stands on its crowning row: ${squareName(sq)}`)
      board.push({ ...piece })
    }
  })
  return { board, turn, quiet: 0 }
}

export function toDiagram(pos: Position): string[] {
  const rows: string[] = []
  for (let row = 0; row < 8; row++) {
    let line = ''
    for (let col = 0; col < 8; col++) {
      const p = pos.board[squareAt(row, col)]
      line += p ? (p.side === 'dark' ? (p.king ? 'D' : 'd') : p.king ? 'L' : 'l') : '.'
    }
    rows.push(line)
  }
  return rows
}

export const START_DIAGRAM = [
  '.l.l.l.l',
  'l.l.l.l.',
  '.l.l.l.l',
  '........',
  '........',
  'd.d.d.d.',
  '.d.d.d.d',
  'd.d.d.d.',
] as const

export const startPosition = (): Position => fromDiagram(START_DIAGRAM, 'dark')

export function countPieces(pos: Position, side: Side): { men: number; kings: number } {
  let men = 0
  let kings = 0
  for (const p of pos.board) {
    if (p?.side !== side) continue
    if (p.king) kings++
    else men++
  }
  return { men, kings }
}