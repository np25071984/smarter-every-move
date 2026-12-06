import { describe, expect, it } from 'vitest'
import { fromDiagram, parseSquare, startPosition } from '../rules/board'
import { findMove, legalMoves } from '../rules/moves'
import { warnMove } from './coach'

describe('Pip’s warning', () => {
  // c3-d4 walks into e5xc3; c3-b4 is safe.
  const pos = fromDiagram(['........', '........', '........', '....l...', '........', '..d.....', '........', '........'])

  it('names the capture a move walks into', () => {
    const warning = warnMove(pos, findMove(pos, 'c3-d4'))
    expect(warning?.reply.from).toBe(parseSquare('e5'))
    expect(warning?.lost).toEqual([parseSquare('d4')])
  })

  it('stays quiet for a safe move', () => {
    expect(warnMove(pos, findMove(pos, 'c3-b4'))).toBeNull()
  })

  it('stays quiet when a piece is traded back', () => {
    // d4 is taken by e5xc3, and b2xd4 takes back: an even trade. a1 stops light jumping on over b2.
    const trade = fromDiagram(['........', '........', '........', '....l...', '........', '..d.....', '.d......', 'd.......'])
    expect(warnMove(trade, findMove(trade, 'c3-d4'))).toBeNull()
  })

  it('stays quiet when every move loses the same', () => {
    // Either move walks into a capture, so there is nothing better to suggest.
    const cornered = fromDiagram(['........', '........', '........', '..l...l.', '........', '....d...', '........', '........'])
    for (const move of legalMoves(cornered)) expect(warnMove(cornered, move)).toBeNull()
  })

  it('stays quiet for every opening move', () => {
    const start = startPosition()
    for (const move of legalMoves(start)) expect(warnMove(start, move)).toBeNull()
  })
})
