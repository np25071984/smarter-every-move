import { describe, expect, it } from 'vitest'
import { fromDiagram, startPosition } from './board'
import { afterReply, addPosition, currentPosition, gameOutcome, opponentOpened, pickSide, startGame, takeBack } from './game'
import { applyMove, DRAW_OFFER_PLIES, findMove } from './moves'

const kings = fromDiagram(['.......L', '........', '........', '........', '........', '........', '........', 'D.......'])
const play = (game: ReturnType<typeof startGame>, name: string, childMove: boolean) => {
  const pos = currentPosition(game)
  return addPosition(game, applyMove(pos, findMove(pos, name)), childMove)
}

describe('the game record', () => {
  it('gives the child either side, half the time each', () => {
    expect([0, 0.49, 0.5, 0.99].map(pickSide)).toEqual(['dark', 'dark', 'light', 'light'])
  })

  it('knows when the opponent opened a game the child plays as light', () => {
    let game = play(startGame(startPosition()), 'c3-d4', false)
    expect(opponentOpened(game)).toBe(true)
    game = play(play(game, 'f6-g5', true), 'b2-c3', false)
    expect(opponentOpened(game)).toBe(false)
    expect(opponentOpened(takeBack(game))).toBe(true)
    expect(opponentOpened(play(startGame(startPosition()), 'c3-d4', true))).toBe(false)
  })

  it('counts a win for light when dark can’t move', () => {
    const game = play(startGame(fromDiagram(['........', '........', '........', '........', '........', '..l.....', '.d......', '........'], 'light')), 'c3xa1', true)
    expect(gameOutcome(game)).toEqual({ kind: 'won', winner: 'light' })
  })

  it('takes back the child’s last move with the reply to it', () => {
    let game = play(play(startGame(kings), 'a1-b2', true), 'h8-g7', false)
    game = play(game, 'b2-c3', true)
    expect(takeBack(game).line).toEqual(game.line.slice(0, 3))
    expect(takeBack(takeBack(game)).line).toEqual([kings])
    expect(takeBack(startGame(kings))).toEqual(startGame(kings))
  })

  it('draws on the third repetition, counting only positions still in the record', () => {
    let game = startGame(kings)
    for (const [name, child] of [['a1-b2', true], ['h8-g7', false], ['b2-a1', true], ['g7-h8', false]] as const) game = play(game, name, child)
    expect(gameOutcome(game).kind).toBe('playing')
    for (const [name, child] of [['a1-b2', true], ['h8-g7', false], ['b2-a1', true], ['g7-h8', false]] as const) game = play(game, name, child)
    expect(gameOutcome(game)).toEqual({ kind: 'draw', why: 'repeat' })
    expect(gameOutcome(takeBack(game)).kind).toBe('playing')
  })

  it('decides what follows the opponent’s move', () => {
    const quiet = startGame({ ...kings, quiet: DRAW_OFFER_PLIES })
    expect(afterReply(quiet, true)).toBe('offerDraw')
    expect(afterReply(startGame(kings), true)).toBe('playQueued')
    expect(afterReply(startGame(kings), false)).toBe('yourTurn')
  })
})
