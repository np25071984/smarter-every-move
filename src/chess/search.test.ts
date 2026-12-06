import { describe, expect, it } from 'vitest'
import { seededRng } from '../ai/rng'
import { fromFen, startPosition, type Position } from './board'
import { CHESS_LEVELS, chessLevelById, type ChessLevel } from './levels'
import { applyMove, moveName, outcome } from './moves'
import { chooseMove, evaluate, scoreMoves } from './search'

const best = (fen: string, depth: number) => {
  const scored = scoreMoves(fromFen(fen), depth).sort((a, b) => b.score - a.score)
  return moveName(scored[0]!.move)
}

/** Plays 60 plies, or to the end, and returns the side ahead: by the result, else by material; null if level. */
function play(white: ChessLevel, black: ChessLevel, seed: number): 'white' | 'black' | null {
  const rng = seededRng(seed)
  let pos: Position = startPosition()
  const line: Position[] = []
  for (let ply = 0; ply < 60; ply++) {
    const result = outcome(pos, line)
    if (result.kind === 'won') return result.winner
    if (result.kind === 'draw') return null
    line.push(pos)
    pos = applyMove(pos, chooseMove(pos, pos.turn === 'white' ? white : black, rng))
  }
  const score = evaluate(pos, 'white')
  return score > 0 ? 'white' : score < 0 ? 'black' : null
}

describe('the chess AI', () => {
  it('takes a free piece and mates in one', () => {
    expect(best('4k3/8/8/3q4/8/8/8/3QK3 w - - 0', 0)).toBe('d1xd5')
    expect(best('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0', 0)).toBe('a1-a8')
  })

  it('mates on the last quiet ply and sees a promotion past its depth', () => {
    expect(scoreMoves({ ...fromFen('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0'), quiet: 99 }, 0).some((s) => s.score > 50_000)).toBe(true)
    // At depth 0, a7-a8=Q is a quiet move; it must still beat the king's step.
    expect(best('7k/P7/8/8/8/8/8/K7 w - - 0', 0)).toBe('a7-a8=Q')
  })

  it('doesn’t give its queen away', () => {
    // Qd1-d5?? is taken by the pawn on e6.
    expect(best('4k3/8/4p3/8/8/8/8/3QK3 w - - 0', 0)).not.toBe('d1-d5')
  })

  it('repeats a game from the same seed', () => {
    const game = (seed: number) => {
      const rng = seededRng(seed)
      let pos = startPosition()
      const moves: string[] = []
      for (let i = 0; i < 10; i++) {
        const move = chooseMove(pos, chessLevelById('fox'), rng)
        moves.push(moveName(move))
        pos = applyMove(pos, move)
      }
      return moves
    }
    expect(game(3)).toEqual(game(3))
  })

  it('gets stronger from level to level', () => {
    for (let i = 1; i < CHESS_LEVELS.length; i++) {
      const weak = CHESS_LEVELS[i - 1]!
      const strong = CHESS_LEVELS[i]!
      let strongWins = 0
      let weakWins = 0
      for (let seed = 0; seed < 3; seed++) {
        const asWhite = play(strong, weak, seed)
        const asBlack = play(weak, strong, seed + 100)
        if (asWhite === 'white') strongWins++
        if (asWhite === 'black') weakWins++
        if (asBlack === 'black') strongWins++
        if (asBlack === 'white') weakWins++
      }
      expect(strongWins, `${strong.id} against ${weak.id}`).toBeGreaterThan(weakWins)
    }
  }, 180_000)
})
