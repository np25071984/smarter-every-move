// The chess board on screen: an SVG of squares and pieces that takes taps and plays moves (docs/IMPLEMENTATION.md §8).

import { colOf, edgeLabels, isLightSquare, rowOf, squareAt, type Kind, type Position, type Square } from '../chess/board'
import { inCheck, kingSquare, legalMoves, type Move } from '../chess/moves'
import { chessTargets, tapChess, type ChessOops } from './chessSelection'
import { svg, wait } from './dom'
import { playSound } from './sounds'

/** Milliseconds a piece takes to move. */
const MOVE_MS = 260

/** The pieces are drawn as the filled chess symbols for both sides, coloured by CSS; U+FE0E asks for text, not emoji. */
const GLYPHS: Record<Kind, string> = { king: '♚', queen: '♛', rook: '♜', bishop: '♝', knight: '♞', pawn: '♟' }
export const glyph = (kind: Kind): string => GLYPHS[kind] + '︎'

export interface ChessBoardOptions {
  /** Called with the move made, or a pawn's four promotions for the child to choose from. */
  onMove: (moves: Move[]) => void
  onOops?: (oops: ChessOops) => void
  /** Called when the child taps the board while it takes no moves. */
  onIdleTap?: () => void
  /** Whether the squares' names are written on the board (`showsCoordinates`). */
  coordinates: boolean
}

export class ChessBoardView {
  readonly element: SVGSVGElement
  private pos: Position | null = null
  private legal: Move[] = []
  private selected: Square | null = null
  private interactive = false
  private highlight: Square[] = []
  private glow: Square[] = []
  private danger: Square[] = []
  private threat: Square[] = []
  private lastMove: Move | null = null
  /** True when the board is turned round, so black's side is at the bottom. */
  private flipped = false
  private readonly layer: SVGGElement
  private readonly coords: SVGGElement
  private readonly marks: SVGGElement
  private readonly pieces: SVGGElement

  constructor(private readonly options: ChessBoardOptions) {
    this.element = svg('svg', { viewBox: '0 0 8 8', class: 'board chess', role: 'grid' })
    const squares = svg('g')
    for (let sq = 0; sq < 64; sq++) {
      const rect = svg('rect', { x: colOf(sq), y: rowOf(sq), width: 1, height: 1, class: isLightSquare(sq) ? 'light' : 'dark' })
      rect.addEventListener('pointerdown', () => this.tap(sq))
      squares.append(rect)
    }
    this.coords = svg('g', { class: 'coords' })
    this.marks = svg('g', { class: 'marks' })
    this.pieces = svg('g', { class: 'pieces' })
    this.layer = svg('g')
    this.layer.append(squares, this.marks, this.pieces)
    // Above the pieces, so a piece on an edge square can't hide its label; outside the layer, so the labels never turn.
    this.element.append(this.layer, this.coords)
    this.drawCoordinates()
  }

  /** Turns the board round, for a child playing black; the pieces and the labels stay upright. Call before `show`. */
  setFlipped(flipped: boolean): void {
    this.flipped = flipped
    if (flipped) this.layer.setAttribute('transform', 'rotate(180 4 4)')
    else this.layer.removeAttribute('transform')
    this.drawCoordinates()
  }

  /** Writes the squares' names in the corners of the edge squares nearest the child. */
  private drawCoordinates(): void {
    this.coords.replaceChildren()
    if (!this.options.coordinates) return
    // Where a square is drawn on screen, after the layer's turn.
    const screen = (n: number) => (this.flipped ? 7 - n : n)
    for (const { sq, text, edge } of edgeLabels(this.flipped)) {
      const file = edge === 'file'
      const attrs = {
        x: screen(colOf(sq)) + (file ? 0.94 : 0.06),
        y: screen(rowOf(sq)) + (file ? 0.94 : 0.06),
        'text-anchor': file ? 'end' : 'start',
        'dominant-baseline': file ? 'auto' : 'hanging',
        class: `coord ${isLightSquare(sq) ? 'on-light' : 'on-dark'}`,
      }
      this.coords.append(svg('text', attrs, document.createTextNode(text)))
    }
  }

  /** Shows a position. `interactive` lets the side to move be played by taps. */
  /** `danger` marks the child's piece at risk, `threat` the piece that would take it. */
  show(
    pos: Position,
    opts: { interactive?: boolean; highlight?: readonly Square[]; glow?: readonly Square[]; lastMove?: Move | null; keepSelection?: boolean; danger?: readonly Square[]; threat?: readonly Square[] } = {},
  ): void {
    this.pos = pos
    this.legal = legalMoves(pos)
    this.interactive = opts.interactive ?? false
    this.highlight = [...(opts.highlight ?? [])]
    this.glow = [...(opts.glow ?? [])]
    this.lastMove = opts.lastMove ?? null
    this.danger = [...(opts.danger ?? [])]
    this.threat = [...(opts.threat ?? [])]
    if (!opts.keepSelection) this.selected = null
    this.drawPieces()
    this.drawMarks()
  }

  /** Lets the child pick from `next`, the position after the move being animated; call `show(next, { keepSelection: true })` after. */
  prepare(next: Position): void {
    this.pos = next
    this.legal = legalMoves(next)
    this.interactive = true
    this.selected = null
    this.drawMarks()
  }

  setInteractive(on: boolean): void {
    this.interactive = on
    this.selected = null
    this.drawMarks()
  }

  mark(squares: readonly Square[]): void {
    this.highlight = [...squares]
    this.drawMarks()
  }

  /** Slides the piece, and for castling the rook, then removes the piece captured. Call `show` with the new position after. */
  async animate(move: Move): Promise<void> {
    if (!this.interactive) this.selected = null
    this.highlight = []
    this.glow = []
    this.lastMove = null
    this.danger = []
    this.threat = []
    this.drawMarks()
    const at = (sq: Square) => this.pieces.querySelector<SVGGElement>(`[data-square="${sq}"]`)
    const slide = (piece: SVGGElement | null, to: Square) => {
      if (!piece) return
      // Its tap handler names the square it left; taps go to the squares under it instead.
      piece.style.pointerEvents = 'none'
      this.pieces.append(piece)
      piece.style.transform = this.place(to)
    }
    if (move.capture !== null) at(move.capture)?.classList.add('captured')
    slide(at(move.from), move.to)
    if (move.castle) {
      const row = rowOf(move.from)
      const [rookFrom, rookTo] = move.castle === 'short' ? [7, 5] : [0, 3]
      slide(at(squareAt(row, rookFrom)), squareAt(row, rookTo))
    }
    await wait(MOVE_MS)
    playSound(move.capture === null ? 'move' : 'capture')
    if (move.promotion) playSound('crown')
  }

  private tap(sq: Square): void {
    if (!this.interactive) this.options.onIdleTap?.()
    if (!this.interactive || !this.pos) return
    const result = tapChess(this.pos, this.legal, this.selected, sq)
    this.selected = result.selected
    this.drawMarks()
    if (result.oops) this.options.onOops?.(result.oops)
    if (result.moves) this.options.onMove(result.moves)
  }

  private drawPieces(): void {
    this.pieces.replaceChildren()
    this.pos?.board.forEach((p, sq) => {
      if (!p) return
      const g = svg('g', { class: `piece ${p.side}`, 'data-square': sq })
      g.style.transform = this.place(sq)
      g.append(svg('text', { class: 'glyph', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, document.createTextNode(glyph(p.kind))))
      g.addEventListener('pointerdown', () => this.tap(sq))
      this.pieces.append(g)
    })
  }

  private drawMarks(): void {
    this.marks.replaceChildren()
    const square = (sq: Square, cls: string) => this.marks.append(svg('rect', { x: colOf(sq), y: rowOf(sq), width: 1, height: 1, class: cls }))
    if (this.lastMove) for (const sq of [this.lastMove.from, this.lastMove.to]) square(sq, 'last')
    // With pieces to glow, the squares shine once and fade, then the pieces take over.
    for (const sq of this.highlight) square(sq, this.glow.length > 0 ? 'shine brief' : 'shine')
    for (const sq of this.glow) this.marks.append(svg('circle', { cx: colOf(sq) + 0.5, cy: rowOf(sq) + 0.5, r: 0.48, class: 'halo' }))
    for (const sq of this.danger) square(sq, 'danger')
    for (const sq of this.threat) square(sq, 'threat')
    // A king in check glows red, so the child sees why only some moves are allowed.
    if (this.pos && inCheck(this.pos)) square(kingSquare(this.pos, this.pos.turn), 'check')
    if (this.selected === null || !this.interactive || !this.pos) return
    square(this.selected, 'selected')
    for (const sq of chessTargets(this.legal, this.selected)) {
      const taking = this.pos.board[sq] !== null || this.legal.some((m) => m.from === this.selected && m.to === sq && m.capture !== null)
      this.marks.append(svg('circle', { cx: colOf(sq) + 0.5, cy: rowOf(sq) + 0.5, r: taking ? 0.42 : 0.14, class: taking ? 'target taking' : 'target' }))
    }
  }

  /** The CSS transform that puts a piece on a square; in an SVG, CSS pixels are viewBox units. On a turned board the piece turns back, so it stays upright. */
  private place(sq: Square): string {
    return `translate(${colOf(sq) + 0.5}px, ${rowOf(sq) + 0.5}px)${this.flipped ? ' rotate(180deg)' : ''}`
  }
}
