import { describe, expect, it } from 'vitest'
import { fromDiagram, parseSquare, startPosition } from '../rules/board'
import { findMove, legalMoves, moveName } from '../rules/moves'
import { addStop, helpReason, interruption, nextTurn, NO_STOPS, suggestMove, warnMove } from './coach'
import { COACH_INTERRUPTIONS } from './levels'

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

  it('warns on only a few turns a game, as often as it likes on each', () => {
    let stops = NO_STOPS
    for (let turn = 0; turn < COACH_INTERRUPTIONS; turn++) {
      for (let retry = 0; retry < 3; retry++) {
        expect(interruption(pos, findMove(pos, 'c3-d4'), stops)?.reply.from).toBe(parseSquare('e5'))
        stops = addStop(stops)
      }
      stops = nextTurn(stops)
    }
    expect(stops.count).toBe(COACH_INTERRUPTIONS)
    expect(interruption(pos, findMove(pos, 'c3-d4'), stops)).toBeNull()
  })

  it('stays quiet for every opening move', () => {
    const start = startPosition()
    for (const move of legalMoves(start)) expect(warnMove(start, move)).toBeNull()
  })
})

describe('Pip’s help', () => {
  const reason = (rows: string[], name: string) => {
    const pos = fromDiagram(rows)
    return helpReason(pos, findMove(pos, name))
  }

  it('gives the reason a move is good', () => {
    // Dark c3, light d4: c3xe5 captures.
    expect(reason(['........', '........', '........', '........', '...l....', '..d.....', '........', '........'], 'c3xe5')).toBe('capture')
    // Dark a7 crowns on b8.
    expect(reason(['........', 'd.......', '........', '........', '........', '........', '.......l', '........'], 'a7-b8')).toBe('crown')
    // Light e5 threatens to take d4 by landing on c3, and f6 stops d4 taking e5; d4-c5 steps out of it.
    expect(reason(['........', '........', '.....l..', '....l...', '...d....', '........', '........', '........'], 'd4-c5')).toBe('rescue')
    expect(reason(['........', '........', '........', '........', '........', '..d.....', '.......l', '........'], 'c3-b4')).toBe('forward')
    expect(reason(['........', '........', '........', '........', '........', '..D.....', '.......l', '........'], 'c3-d2')).toBe('safe')
    // c3-d4 is taken by e5xc3 and b2xd4 takes back; a1 stops light jumping on.
    expect(reason(['........', '........', '........', '....l...', '........', '..d.....', '.d......', 'd.......'], 'c3-d4')).toBe('trade')
    expect(reason(['........', '........', '........', '....l...', '........', '..d.....', '........', '........'], 'c3-d4')).toBe('least')
  })

  it('never praises a crowning that costs a piece', () => {
    // d4 is stuck and e5xc3 takes it whatever dark does; a7-b8 is the only move.
    expect(reason(['........', 'd.......', '.l...l..', '..l.l...', '...d....', '........', '........', '........'], 'a7-b8')).toBe('least')
  })

  it('suggests a safe move over one that gives a piece away', () => {
    expect(moveName(suggestMove(pos())!.move)).toBe('c3-b4')
  })

  it('suggests a move in the opening', () => {
    expect(suggestMove(startPosition())?.reason).toBe('forward')
  })
})

function pos() {
  return fromDiagram(['........', '........', '........', '....l...', '........', '..d.....', '........', '........'])
}
