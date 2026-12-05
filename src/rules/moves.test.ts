import { describe, expect, it } from 'vitest'
import { fromDiagram, parseSquare, startPosition, toDiagram } from './board'
import { applyMove, DRAW_QUIET_PLIES, findMove, legalMoves, moveName, outcome } from './moves'

const names = (diagram: string[], turn: 'dark' | 'light' = 'dark') => legalMoves(fromDiagram(diagram, turn)).map(moveName).sort()

describe('legal moves', () => {
  it('gives dark seven opening moves', () => {
    expect(legalMoves(startPosition()).map(moveName).sort()).toEqual(['a3-b4', 'c3-b4', 'c3-d4', 'e3-d4', 'e3-f4', 'g3-f4', 'g3-h4'])
  })

  it('moves men forward only and kings both ways', () => {
    expect(names(['........', '........', '........', '....d...', '........', '........', '........', '........'])).toEqual(['e5-d6', 'e5-f6'])
    expect(names(['........', '........', '........', '....D...', '........', '........', '........', '........'])).toEqual(['e5-d4', 'e5-d6', 'e5-f4', 'e5-f6'])
    expect(names(['........', '........', '........', '....l...', '........', '........', '........', '........'], 'light')).toEqual(['e5-d4', 'e5-f4'])
  })

  it('makes capturing compulsory', () => {
    expect(names(['........', '........', '........', '........', '...l....', '..d.....', '.......d', '........'])).toEqual(['c3xe5'])
  })

  it('lets a man capture forwards only', () => {
    expect(names(['........', '........', '........', '........', '........', '..d.....', '.l......', '........'])).toEqual(['c3-b4', 'c3-d4'])
  })

  it('continues a capture while it can and offers every branch', () => {
    const rows = ['........', '........', '...l.l..', '........', '...l....', '..d.....', '........', '........']
    expect(names(rows)).toEqual(['c3xe5xc7', 'c3xe5xg7'])
  })

  it('ends a man’s capture when it is crowned', () => {
    const rows = ['........', '..l.l...', '...d....', '........', '........', '........', '........', '........']
    expect(names(rows)).toEqual(['d6xb8', 'd6xf8'])
    const after = applyMove(fromDiagram(rows), findMove(fromDiagram(rows), 'd6xb8'))
    expect(after.board[parseSquare('b8')]).toEqual({ side: 'dark', king: true })
  })

  it('lets a king capture backwards and return over its own starting square', () => {
    const rows = ['........', '..l.l...', '........', '..l.l...', '...D....', '........', '........', '........']
    expect(names(rows)).toEqual(['d4xb6xd8xf6xd4', 'd4xf6xd8xb6xd4'])
  })
})

describe('applying moves', () => {
  it('removes the captured piece and passes the turn', () => {
    const pos = fromDiagram(['........', '........', '........', '........', '...l....', '..d.....', '.......d', '........'])
    const after = applyMove(pos, findMove(pos, 'c3xe5'))
    expect(toDiagram(after)).toEqual(['........', '........', '........', '....d...', '........', '........', '.......d', '........'])
    expect(after.turn).toBe('light')
  })

  it('crowns a man on the far row', () => {
    const pos = fromDiagram(['........', '..d.....', '........', '........', '........', '........', '........', 'L.......'])
    const after = applyMove(pos, findMove(pos, 'c7-b8'))
    expect(after.board[parseSquare('b8')]?.king).toBe(true)
  })
})

describe('outcome', () => {
  it('lets the side with no moves lose', () => {
    expect(outcome(fromDiagram(['........', '........', '........', '........', '........', '........', '........', 'D.......'], 'light'))).toEqual({ kind: 'won', winner: 'dark' })
    // Dark's man on a1 is blocked by light pieces it can't jump.
    expect(outcome(fromDiagram(['........', '........', '........', '........', '........', '..l.....', '.l......', 'd.......'], 'dark'))).toEqual({ kind: 'won', winner: 'light' })
  })

  it('draws after forty quiet moves each', () => {
    const pos = { ...fromDiagram(['.......L', '........', '........', '........', '........', '........', '........', 'D.......']), quiet: DRAW_QUIET_PLIES }
    expect(outcome(pos)).toEqual({ kind: 'draw' })
  })

  it('counts only king moves without a capture as quiet', () => {
    const pos = fromDiagram(['.......L', '........', '........', '........', '........', '........', '.d......', '....D...'])
    expect(applyMove(pos, findMove(pos, 'e1-f2')).quiet).toBe(1)
    expect(applyMove(pos, findMove(pos, 'b2-c3')).quiet).toBe(0)
  })
})