import { describe, expect, it } from 'vitest'
import { fromFen, startPosition } from './board'
import { addPosition, currentPosition, gameOutcome, opponentOpened, pickSide, startChessGame, takeBack, type ChessGame } from './game'
import { applyMove, findMove } from './moves'

const start = fromFen('7k/8/6K1/8/8/8/8/R7 w - - 0')
const play = (game: ChessGame, name: string, childMove: boolean) => addPosition(game, applyMove(currentPosition(game), findMove(currentPosition(game), name)), childMove)

describe('the chess game record', () => {
  it('gives the child either side, half the time each', () => {
    expect([0, 0.49, 0.5, 0.99].map(pickSide)).toEqual(['white', 'white', 'black', 'black'])
  })

  it('knows when the opponent opened a game the child plays as black', () => {
    let game = play(startChessGame(startPosition()), 'e2-e4', false)
    expect(opponentOpened(game)).toBe(true)
    game = play(play(game, 'e7-e5', true), 'g1-f3', false)
    expect(opponentOpened(game)).toBe(false)
    expect(opponentOpened(takeBack(game))).toBe(true)
    expect(opponentOpened(play(startChessGame(startPosition()), 'e2-e4', true))).toBe(false)
  })

  it('counts a win for black by checkmate', () => {
    const game = play(startChessGame(fromFen('r5k1/8/8/8/8/8/5PPP/6K1 b - - 0')), 'a8-a1', true)
    expect(gameOutcome(game)).toEqual({ kind: 'won', winner: 'black' })
  })

  it('takes back the child’s last move with the reply to it', () => {
    const game = play(play(play(startChessGame(start), 'a1-a2', true), 'h8-g8', false), 'a2-a3', true)
    expect(takeBack(game).line).toEqual(game.line.slice(0, 3))
    expect(takeBack(takeBack(game)).line).toEqual([start])
    expect(takeBack(startChessGame(start))).toEqual(startChessGame(start))
  })

  it('draws on the third repetition, counting only positions still in the record', () => {
    let game = startChessGame(start)
    for (let i = 0; i < 2; i++) for (const [name, child] of [['a1-a2', true], ['h8-g8', false], ['a2-a1', true], ['g8-h8', false]] as const) game = play(game, name, child)
    expect(gameOutcome(game)).toEqual({ kind: 'draw', why: 'repeat' })
    expect(gameOutcome(takeBack(game)).kind).toBe('playing')
  })
})
