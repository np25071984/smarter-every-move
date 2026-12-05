import { describe, expect, it } from 'vitest'
import { fromDiagram, parseSquare, startPosition } from '../rules/board'
import { legalMoves, moveName } from '../rules/moves'
import { NO_SELECTION, nextSquares, tapSquare, type Selection } from './selection'

const tapAll = (diagram: string[], squares: string[]) => {
  const pos = fromDiagram(diagram)
  const legal = legalMoves(pos)
  let sel: Selection = NO_SELECTION
  let last: ReturnType<typeof tapSquare> | undefined
  for (const name of squares) {
    last = tapSquare(pos, legal, sel, parseSquare(name))
    sel = last.selection
  }
  return { ...last!, legal, pos }
}

const branching = ['........', '........', '...l.l..', '........', '...l....', '..d.....', '........', '........']

describe('tapping the board', () => {
  it('selects a piece and moves it to a tapped square', () => {
    const pos = startPosition()
    const legal = legalMoves(pos)
    const selected = tapSquare(pos, legal, NO_SELECTION, parseSquare('c3'))
    expect(nextSquares(legal, selected.selection).map(String).sort()).toEqual([parseSquare('b4'), parseSquare('d4')].map(String).sort())
    expect(moveName(tapSquare(pos, legal, selected.selection, parseSquare('d4')).move!)).toBe('c3-d4')
  })

  it('walks a capture of several jumps square by square', () => {
    const halfway = tapAll(branching, ['c3', 'e5'])
    expect(halfway.move).toBeUndefined()
    expect(tapAll(branching, ['c3', 'e5', 'g7']).move && moveName(tapAll(branching, ['c3', 'e5', 'g7']).move!)).toBe('c3xe5xg7')
  })

  it('takes a tap on the end of a capture when only one move ends there', () => {
    expect(moveName(tapAll(branching, ['c3', 'c7']).move!)).toBe('c3xe5xc7')
  })

  it('says why a piece can’t be picked', () => {
    const capture = ['........', '........', '........', '........', '...l....', '..d.....', '.......d', '........']
    expect(tapAll(capture, ['h2']).oops).toBe('oops.mustCapture')
    expect(tapAll(capture, ['d4']).oops).toBe('oops.notYours')
    expect(tapAll(['........', '........', '........', '........', '........', '..l.....', '.l......', 'd.......'], ['a1']).oops).toBe('oops.noMoves')
  })

  it('switches to another piece before a capture has begun', () => {
    const r = tapAll(['........', '........', '........', '........', '........', '..d.d...', '........', '........'], ['c3', 'e3'])
    expect(r.selection.from).toBe(parseSquare('e3'))
  })
})
