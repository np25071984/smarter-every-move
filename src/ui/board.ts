// The board on screen: an SVG of squares and pieces that takes taps and plays moves (docs/IMPLEMENTATION.md §5).

import { colOf, crownRow, isPlayable, parseSquare, rowOf, type Position, type Square } from '../rules/board'
import { legalMoves, type Move } from '../rules/moves'
import { svg, wait } from './dom'
import { NO_SELECTION, nextSquares, tapSquare, type Oops, type Selection } from './selection'
import { playSound } from './sounds'

/** Milliseconds a piece takes for each step or jump. */
const STEP_MS = 220

export interface BoardOptions {
  /** Called with a complete legal move the child made. */
  onMove: (move: Move) => void
  /** Called when a tap can't select anything, with the reason to show. */
  onOops?: (oops: Oops) => void
  /** Called with the square when the child taps the board while it takes no moves. */
  onIdleTap?: (sq: Square) => void
}

export class BoardView {
  readonly element: SVGSVGElement
  private pos: Position | null = null
  private legal: Move[] = []
  private selection: Selection = NO_SELECTION
  private interactive = false
  private highlight: Square[] = []
  private glow: Square[] = []
  private danger: readonly Square[] = []
  private threat: readonly Square[] = []
  private lastMove: Move | null = null
  private readonly marks: SVGGElement
  private readonly pieces: SVGGElement

  constructor(private readonly options: BoardOptions) {
    this.element = svg('svg', { viewBox: '0 0 8 8', class: 'board', role: 'grid' })
    const squares = svg('g')
    for (let sq = 0; sq < 64; sq++) {
      const rect = svg('rect', { x: colOf(sq), y: rowOf(sq), width: 1, height: 1, class: isPlayable(sq) ? 'dark' : 'light' })
      rect.addEventListener('pointerdown', () => this.tap(sq))
      squares.append(rect)
    }
    this.marks = svg('g', { class: 'marks' })
    this.pieces = svg('g', { class: 'pieces' })
    this.element.append(squares, this.marks, this.pieces)
  }

  /** Shows a position. `interactive` lets the side to move be played by taps. */
  /** `danger` marks the child's pieces at risk, `threat` the pieces that would take them. */
  show(
    pos: Position,
    opts: { interactive?: boolean; highlight?: readonly string[]; glow?: readonly string[]; lastMove?: Move | null; danger?: readonly Square[]; threat?: readonly Square[]; keepSelection?: boolean } = {},
  ): void {
    this.pos = pos
    this.legal = legalMoves(pos)
    this.interactive = opts.interactive ?? false
    this.highlight = (opts.highlight ?? []).map(parseSquare)
    this.glow = (opts.glow ?? []).map(parseSquare)
    this.lastMove = opts.lastMove ?? null
    this.danger = opts.danger ?? []
    this.threat = opts.threat ?? []
    if (!opts.keepSelection) this.selection = NO_SELECTION
    this.drawPieces()
    this.drawMarks()
  }

  /**
   * Lets the child pick from `next`, the position after the move about to be animated, while its piece
   * is on the way. Call `show(next, { keepSelection: true })` once the animation ends.
   */
  prepare(next: Position): void {
    this.pos = next
    this.legal = legalMoves(next)
    this.interactive = true
    this.selection = NO_SELECTION
    this.drawMarks()
  }

  /** Lights up squares without redrawing the pieces, as during an animation. */
  mark(squares: readonly Square[]): void {
    this.highlight = [...squares]
    this.drawMarks()
  }

  setInteractive(on: boolean): void {
    this.interactive = on
    this.selection = NO_SELECTION
    this.drawMarks()
  }

  /** Moves the piece along its path, then fades the captured pieces. Call `show` with the new position after. A selection made after `prepare` stays. */
  async animate(move: Move): Promise<void> {
    if (!this.interactive) this.selection = NO_SELECTION
    this.highlight = []
    this.glow = []
    this.lastMove = null
    this.danger = []
    this.threat = []
    this.drawMarks()
    const piece = this.pieces.querySelector<SVGGElement>(`[data-square="${move.from}"]`)
    if (!piece) return
    // Read from the drawn piece: after `prepare`, the position already has it moved.
    const mover = { side: piece.classList.contains('dark') ? 'dark' : 'light', king: piece.classList.contains('king') } as const
    // Its tap handler still names the square it left; taps go to the squares under it instead.
    piece.style.pointerEvents = 'none'
    this.pieces.append(piece)
    for (const [i, sq] of move.path.entries()) {
      piece.style.transform = place(sq)
      await wait(STEP_MS)
      const captured = move.captures[i]
      // Each jump takes its piece off as it lands, with a pop.
      if (captured !== undefined) this.pieces.querySelector(`[data-square="${captured}"]`)?.classList.add('captured')
      playSound(captured === undefined ? 'move' : 'capture')
    }
    const to = move.path[move.path.length - 1]!
    if (!mover.king && rowOf(to) === crownRow(mover.side)) {
      playSound('crown')
    }
    await wait(STEP_MS)
  }

  private tap(sq: Square): void {
    if (!this.interactive) this.options.onIdleTap?.(sq)
    // Moves happen on dark squares only; a light one answers nothing during play.
    if (!this.interactive || !this.pos || !isPlayable(sq)) return
    const result = tapSquare(this.pos, this.legal, this.selection, sq)
    this.selection = result.selection
    this.drawMarks()
    if (result.oops) this.options.onOops?.(result.oops)
    if (result.move) this.options.onMove(result.move)
  }

  private drawPieces(): void {
    this.pieces.replaceChildren()
    this.pos?.board.forEach((p, sq) => {
      if (!p) return
      const g = svg('g', { class: `piece ${p.side}${p.king ? ' king' : ''}`, 'data-square': sq })
      g.style.transform = place(sq)
      g.append(svg('circle', { r: 0.4, class: 'rim' }), svg('circle', { r: 0.31, class: 'face' }))
      if (p.king) g.append(svg('path', { class: 'crown', d: 'M-0.2 0.1 L-0.22 -0.12 L-0.1 0 L0 -0.16 L0.1 0 L0.22 -0.12 L0.2 0.1 Z' }))
      g.addEventListener('pointerdown', () => this.tap(sq))
      this.pieces.append(g)
    })
  }

  private drawMarks(): void {
    this.marks.replaceChildren()
    const square = (sq: Square, cls: string) => this.marks.append(svg('rect', { x: colOf(sq), y: rowOf(sq), width: 1, height: 1, class: cls }))
    if (this.lastMove) for (const sq of [this.lastMove.from, ...this.lastMove.path]) square(sq, 'last')
    // With pieces to glow, the squares shine once and fade, then the pieces take over.
    for (const sq of this.highlight) square(sq, this.glow.length > 0 ? 'shine brief' : 'shine')
    for (const sq of this.glow) this.marks.append(svg('circle', { cx: colOf(sq) + 0.5, cy: rowOf(sq) + 0.5, r: 0.48, class: 'halo' }))
    for (const sq of this.danger) square(sq, 'danger')
    for (const sq of this.threat) square(sq, 'threat')
    const sel = this.selection
    if (sel.from === null || !this.interactive) return
    square(sel.from, 'selected')
    for (const sq of sel.path) square(sq, 'selected')
    for (const sq of nextSquares(this.legal, sel)) {
      const dot = svg('circle', { cx: colOf(sq) + 0.5, cy: rowOf(sq) + 0.5, r: 0.14, class: 'target' })
      this.marks.append(dot)
    }
  }
}

/** The CSS transform that puts a piece on a square; in an SVG, CSS pixels are viewBox units. */
const place = (sq: Square): string => `translate(${colOf(sq) + 0.5}px, ${rowOf(sq) + 0.5}px)`