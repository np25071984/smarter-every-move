import { describe, expect, it } from 'vitest'
import { fromFen } from './board'
import { addPosition, currentPosition, gameOutcome, startChessGame, takeBack, type ChessGame } from './game'
import { applyMove, findMove } from './moves'

const start = fromFen('7k/8/6K1/8/8/8/8/R7 w - - 0')
const play = (game: ChessGame, name: string, childMove: boolean) => addPosition(game, applyMove(currentPosition(game), findMove(currentPosition(game), name)), childMove)

describe('the chess game record', () => {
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
