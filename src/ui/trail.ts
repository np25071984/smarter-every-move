// The opponent's last move drawn on the board: a bent line through its hops, and ghosts of the pieces it took (docs/SPEC.md §3).

import { colOf, rowOf, type Piece, type Position, type Square } from '../rules/board'
import type { Move } from '../rules/moves'

/** A piece taken by the last move, drawn faded on the square it left. */
export interface Ghost {
  square: Square
  piece: Piece
}

export interface Trail {
  move: Move
  lost: Ghost[]
}

/** The trail of `move` played from `before`. */
export function trailOf(before: Position, move: Move): Trail {
  const lost = move.captures.flatMap((square) => {
    const piece = before.board[square]
    return piece ? [{ square, piece }] : []
  })
  return { move, lost }
}

/** How far each hop bows out to the side, as a share of its length. */
const BEND = 0.36
/** How far the arrowhead's tip stops short of the landing square's centre, so it touches the piece standing there. */
const TIP_GAP = 0.42
/** The arrowhead's length and half its width, in squares. */
const HEAD_LENGTH = 0.32
const HEAD_HALF_WIDTH = 0.2

type Point = { x: number; y: number }

const lerp = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
/** The point at `t` on the quadratic curve from `a` to `c`, bent towards `b`. */
const onCurve = (a: Point, b: Point, c: Point, t: number): Point => lerp(lerp(a, b, t), lerp(b, c, t), t)

/** The last `t` at which the curve is still `gap` from its end, found by halving: the distance only shrinks near the end. */
function stopShort(a: Point, b: Point, c: Point, gap: number): number {
  let lo = 0
  let hi = 1
  for (let i = 0; i < 30; i++) {
    const t = (lo + hi) / 2
    const p = onCurve(a, b, c, t)
    if (Math.hypot(p.x - c.x, p.y - c.y) > gap) lo = t
    else hi = t
  }
  return lo
}

/**
 * The line's SVG path, one arc per hop from square centre to square centre, and the arrowhead's three points.
 * A jump's arc bows past the piece it took, so the ghost stays clear; every arc bows the same way, like a hand drawing hops.
 * The arrowhead's tip and base both lie on the last arc, the tip at the rim of the piece that moved, and the line stops at the base:
 * aimed along the arc's direction at the square's centre, the head would point askew where a short hop bends sharply.
 */
export function trailShape(move: Move): { d: string; head: string } {
  const centre = (sq: Square): Point => ({ x: colOf(sq) + 0.5, y: rowOf(sq) + 0.5 })
  const round = (n: number) => Math.round(n * 1000) / 1000
  const xy = (p: Point) => `${round(p.x)} ${round(p.y)}`
  const hops: [Point, Point, Point][] = []
  let from = centre(move.from)
  for (const sq of move.path) {
    const to = centre(sq)
    const dx = to.x - from.x
    const dy = to.y - from.y
    hops.push([from, { x: (from.x + to.x) / 2 - dy * BEND, y: (from.y + to.y) / 2 + dx * BEND }, to])
    from = to
  }
  const [a, b, c] = hops.pop()!
  const tip = onCurve(a, b, c, stopShort(a, b, c, TIP_GAP))
  const tBase = stopShort(a, b, c, TIP_GAP + HEAD_LENGTH)
  const base = onCurve(a, b, c, tBase)
  const parts = [`M${xy(hops[0]?.[0] ?? a)}`, ...hops.map(([, ctl, to]) => `Q${xy(ctl)} ${xy(to)}`), `Q${xy(lerp(a, b, tBase))} ${xy(base)}`]
  const len = Math.hypot(tip.x - base.x, tip.y - base.y) || 1
  const ux = (tip.x - base.x) / len
  const uy = (tip.y - base.y) / len
  const head = [tip, { x: base.x - uy * HEAD_HALF_WIDTH, y: base.y + ux * HEAD_HALF_WIDTH }, { x: base.x + uy * HEAD_HALF_WIDTH, y: base.y - ux * HEAD_HALF_WIDTH }]
    .map((p) => `${round(p.x)},${round(p.y)}`)
    .join(' ')
  return { d: parts.join(' '), head }
}
