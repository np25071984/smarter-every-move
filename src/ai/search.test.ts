import { describe, expect, it } from 'vitest'
import { fromDiagram, startPosition, type Position } from '../rules/board'
import { applyMove, moveName, outcome } from '../rules/moves'
import { LEVELS, levelById, type Level } from './levels'
import { seededRng } from './rng'
import { chooseMove, pickMove, scoreMoves } from './search'

/** Plays one game and returns the winner, or null for a draw or a game cut short. */
function play(dark: Level, light: Level, seed: number): 'dark' | 'light' | null {
  const rng = seededRng(seed)
  let pos: Position = startPosition()
  for (let ply = 0; ply < 300; ply++) {
    const result = outcome(pos)
    if (result.kind === 'won') return result.winner
    if (result.kind === 'draw') return null
    pos = applyMove(pos, chooseMove(pos, pos.turn === 'dark' ? dark : light, rng))
  }
  return null
}

describe('the AI', () => {
  it('doesn’t give a man away', () => {
    // c3-d4 walks into e5xc3; c3-b4 is safe.
    const pos = fromDiagram(['........', '........', '........', '....l...', '........', '..d.....', '........', '........'])
    expect(moveName(chooseMove(pos, { id: 'owl', depth: 2, temperature: 0, coach: false, takeBack: false, slowMoves: false }, seededRng(1)))).toBe('c3-b4')
  })

  it('always plays the best move at temperature 0', () => {
    const scored = scoreMoves(startPosition(), 2)
    const best = Math.max(...scored.map((s) => s.score))
    const rng = seededRng(1)
    for (let i = 0; i < 20; i++) {
      const picked = pickMove(scored, 0, rng)
      expect(scored.find((s) => s.move === picked)!.score).toBe(best)
    }
  })

  it('repeats a game from the same seed', () => {
    const level = levelById('fox')
    const game = (seed: number) => {
      const rng = seededRng(seed)
      let pos = startPosition()
      const moves: string[] = []
      for (let i = 0; i < 20 && outcome(pos).kind === 'playing'; i++) {
        const move = chooseMove(pos, level, rng)
        moves.push(moveName(move))
        pos = applyMove(pos, move)
      }
      return moves
    }
    expect(game(7)).toEqual(game(7))
  })

  it('gets stronger from level to level', () => {
    for (let i = 1; i < LEVELS.length; i++) {
      const weak = LEVELS[i - 1]!
      const strong = LEVELS[i]!
      let strongWins = 0
      let weakWins = 0
      for (let seed = 0; seed < 10; seed++) {
        const asDark = play(strong, weak, seed)
        const asLight = play(weak, strong, seed + 100)
        if (asDark === 'dark') strongWins++
        if (asDark === 'light') weakWins++
        if (asLight === 'light') strongWins++
        if (asLight === 'dark') weakWins++
      }
      expect(strongWins, `${strong.id} against ${weak.id}`).toBeGreaterThan(weakWins * 2)
    }
  }, 60_000)
})
