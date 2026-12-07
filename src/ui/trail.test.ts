import { describe, expect, it } from 'vitest'
import { fromDiagram, parseSquare } from '../rules/board'
import { legalMoves, moveName } from '../rules/moves'
import { trailOf, trailShape } from './trail'

// Dark's man on c3 can jump the man on d4 and then the king on f6.
const double = ['........', '........', '.....L..', '........', '...l....', '..d.....', '........', '........']

describe('trailOf', () => {
  it('keeps each piece taken, man or king, on its own square', () => {
    const pos = fromDiagram(double)
    const move = legalMoves(pos).find((m) => moveName(m) === 'c3xe5xg7')!
    expect(trailOf(pos, move).lost).toEqual([
      { square: parseSquare('d4'), piece: { side: 'light', king: false } },
      { square: parseSquare('f6'), piece: { side: 'light', king: true } },
    ])
  })

  it('has no ghosts for a step', () => {
    const pos = fromDiagram(['........', '........', '........', '........', '........', '..d.....', '........', '........'])
    expect(trailOf(pos, legalMoves(pos)[0]!).lost).toEqual([])
  })
})

describe('trailShape', () => {
  const move = legalMoves(fromDiagram(double)).find((m) => moveName(m) === 'c3xe5xg7')!

  it('draws one arc per hop from the start square, stopping short of the piece that moved', () => {
    const { d } = trailShape(move)
    expect(d.startsWith('M2.5 5.5 ')).toBe(true)
    expect(d.match(/Q/g)).toHaveLength(2)
    const [x, y] = d.split(' ').slice(-2).map(Number)
    expect(Math.hypot(x! - 6.5, y! - 1.5)).toBeGreaterThan(0.6)
  })

  it('bows each jump past the piece it took', () => {
    // The first arc's control point sits off the straight line through d4's centre (3.5, 4.5).
    const [, cx, cy] = /Q(\S+) (\S+)/.exec(trailShape(move).d)!.map(Number)
    expect(Math.hypot(cx! - 3.5, cy! - 4.5)).toBeGreaterThan(0.8)
  })

  it('starts the arrowhead where the line ends and points it at the piece that moved, even on a sharply bent step', () => {
    const step = legalMoves(fromDiagram(['........', '........', '........', '........', '........', '..d.....', '........', '........'])).find((m) => moveName(m) === 'c3-d4')!
    for (const m of [move, step]) {
      const { d, head } = trailShape(m)
      const [tip, left, right] = head.split(' ').map((p) => p.split(',').map(Number) as [number, number])
      const [ex, ey] = d.split(' ').slice(-2).map(Number) as [number, number]
      const base = [(left![0] + right![0]) / 2, (left![1] + right![1]) / 2] as const
      expect(Math.hypot(base[0] - ex, base[1] - ey)).toBeLessThan(0.01)
      const to = m.path[m.path.length - 1]!
      const centre = [(to % 8) + 0.5, Math.floor(to / 8) + 0.5] as const
      const angle = (v: readonly number[]) => Math.atan2(v[1]!, v[0]!)
      const turn = Math.abs(angle([tip![0] - base[0], tip![1] - base[1]]) - angle([centre[0] - base[0], centre[1] - base[1]]))
      expect(Math.min(turn, 2 * Math.PI - turn)).toBeLessThan(0.5)
    }
  })

  it('ends the arrow at the rim of the piece that moved, not under it', () => {
    const [tip] = trailShape(move).head.split(' ').map((p) => p.split(',').map(Number))
    const gap = Math.hypot(tip![0]! - 6.5, tip![1]! - 1.5)
    expect(gap).toBeGreaterThan(0.38)
    expect(gap).toBeLessThan(0.5)
  })
})