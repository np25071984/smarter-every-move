// Chess: the board, its squares and positions written as FEN (docs/IMPLEMENTATION.md §4).

export type Side = 'white' | 'black'
export type Kind = 'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn'

export interface Piece {
  side: Side
  kind: Kind
}

/** A square is row * 8 + col; row 0 is the top of the board, rank 8, black's back rank. */
export type Square = number

export interface Castling {
  /** Towards the h-file. */
  short: boolean
  /** Towards the a-file. */
  long: boolean
}

export interface Position {
  board: (Piece | null)[]
  turn: Side
  /** Whether each side may still castle each way: neither its king nor that rook has moved. */
  castling: Record<Side, Castling>
  /** The square a pawn skipped with its double step on the last move, where en passant lands; else null. */
  enPassant: Square | null
  /** Plies since the last capture or pawn move, for the fifty-move draw. */
  quiet: number
}

export const rowOf = (sq: Square): number => Math.floor(sq / 8)
export const colOf = (sq: Square): number => sq % 8
export const squareAt = (row: number, col: number): Square => row * 8 + col
export const onBoard = (row: number, col: number): boolean => row >= 0 && row < 8 && col >= 0 && col < 8
export const opponent = (side: Side): Side => (side === 'white' ? 'black' : 'white')
/** The row a side's pawns move towards: white starts at the bottom and moves up. */
export const forward = (side: Side): number => (side === 'white' ? -1 : 1)
export const backRow = (side: Side): number => (side === 'white' ? 7 : 0)
export const isLightSquare = (sq: Square): boolean => (rowOf(sq) + colOf(sq)) % 2 === 0

export const squareName = (sq: Square): string => 'abcdefgh'[colOf(sq)]! + String(8 - rowOf(sq))

/**
 * The coordinates written on the edge squares nearest the child: each file's letter along the near edge, each rank's
 * number up the left one. That is rank 1 and the a-file, or, on a board turned round for black, rank 8 and the h-file.
 */
export function edgeLabels(flipped = false): { sq: Square; text: string; edge: 'file' | 'rank' }[] {
  const files = [0, 1, 2, 3, 4, 5, 6, 7].map((col) => ({ sq: squareAt(flipped ? 0 : 7, col), text: 'abcdefgh'[col]!, edge: 'file' as const }))
  const ranks = [0, 1, 2, 3, 4, 5, 6, 7].map((row) => ({ sq: squareAt(row, flipped ? 7 : 0), text: String(8 - row), edge: 'rank' as const }))
  return [...files, ...ranks]
}

export function parseSquare(name: string): Square {
  const col = 'abcdefgh'.indexOf(name[0] ?? '')
  const rank = Number(name.slice(1))
  if (col < 0 || !Number.isInteger(rank) || rank < 1 || rank > 8) throw new Error(`Not a square: ${name}`)
  return squareAt(8 - rank, col)
}

const LETTERS: Record<Kind, string> = { king: 'k', queen: 'q', rook: 'r', bishop: 'b', knight: 'n', pawn: 'p' }
const KINDS = Object.fromEntries(Object.entries(LETTERS).map(([kind, letter]) => [letter, kind])) as Record<string, Kind>

export const pieceLetter = (piece: Piece): string => (piece.side === 'white' ? LETTERS[piece.kind].toUpperCase() : LETTERS[piece.kind])

/** Reads a position in Forsyth–Edwards Notation; the move number, the last field, is ignored. */
export function fromFen(fen: string): Position {
  const [placement = '', turn = 'w', castling = '-', enPassant = '-', quiet = '0'] = fen.trim().split(/\s+/)
  const rows = placement.split('/')
  if (rows.length !== 8) throw new Error(`A FEN needs 8 rows: ${fen}`)
  const board: (Piece | null)[] = []
  for (const row of rows) {
    for (const ch of row) {
      if (/[1-8]/.test(ch)) for (let i = 0; i < Number(ch); i++) board.push(null)
      else {
        const kind = KINDS[ch.toLowerCase()]
        if (!kind) throw new Error(`Unknown piece "${ch}" in ${fen}`)
        board.push({ side: ch === ch.toUpperCase() ? 'white' : 'black', kind })
      }
    }
    if (board.length % 8 !== 0) throw new Error(`A row of 8 squares is needed: ${row}`)
  }
  if (board.length !== 64) throw new Error(`A FEN needs 64 squares: ${fen}`)
  for (let sq = 0; sq < 64; sq++) {
    const p = board[sq]
    if (p?.kind === 'pawn' && (rowOf(sq) === 0 || rowOf(sq) === 7)) throw new Error(`A pawn stands on its last rank: ${squareName(sq)}`)
  }
  const side: Side = turn === 'b' ? 'black' : 'white'
  // A castling right needs the king and that rook on their starting squares.
  const has = (s: Side, col: number, kind: Kind) => {
    const p = board[squareAt(backRow(s), col)]
    return p?.side === s && p.kind === kind
  }
  const right = (s: Side, letter: string, col: number) => castling.includes(letter) && has(s, 4, 'king') && has(s, col, 'rook')
  // An en passant square needs the pawn that just stepped two squares in front of it.
  let ep: Square | null = enPassant === '-' ? null : parseSquare(enPassant)
  if (ep !== null) {
    const stepped = board[ep - forward(side) * 8]
    // Rank 6 with white to move, rank 3 with black.
    const row = side === 'white' ? 2 : 5
    if (rowOf(ep) !== row || stepped?.kind !== 'pawn' || stepped.side === side || board[ep]) ep = null
  }
  return {
    board,
    turn: side,
    castling: { white: { short: right('white', 'K', 7), long: right('white', 'Q', 0) }, black: { short: right('black', 'k', 7), long: right('black', 'q', 0) } },
    enPassant: ep,
    quiet: Number(quiet) || 0,
  }
}

export function toFen(pos: Position): string {
  const rows: string[] = []
  for (let row = 0; row < 8; row++) {
    let text = ''
    let empty = 0
    for (let col = 0; col < 8; col++) {
      const p = pos.board[squareAt(row, col)]
      if (!p) empty++
      else {
        if (empty) text += String(empty)
        empty = 0
        text += pieceLetter(p)
      }
    }
    rows.push(empty ? text + String(empty) : text)
  }
  const c = pos.castling
  const castling = (c.white.short ? 'K' : '') + (c.white.long ? 'Q' : '') + (c.black.short ? 'k' : '') + (c.black.long ? 'q' : '')
  return `${rows.join('/')} ${pos.turn === 'white' ? 'w' : 'b'} ${castling || '-'} ${pos.enPassant === null ? '-' : squareName(pos.enPassant)} ${pos.quiet}`
}

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0'
export const startPosition = (): Position => fromFen(START_FEN)
