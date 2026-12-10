import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CHIRP_KINDS, CHIRPERS, childOutcome, chirpFileKey, chirperOf, strayed, hmmReply, HMM_REPLIES, moveChirp, type MoveFacts } from './opponentChirp'

const move = (facts: Partial<MoveFacts>): MoveFacts => ({ byChild: true, captures: 0, crowns: false, outcome: 'playing', ...facts })

describe('moveChirp', () => {
  it('is dismayed when the child captures or crowns', () => {
    expect(moveChirp(move({ captures: 1 }))).toBe('dismayed')
    expect(moveChirp(move({ crowns: true }))).toBe('dismayed')
    expect(moveChirp(move({}))).toBeNull()
  })

  it('is pleased only by its own multi-jump or crowning', () => {
    expect(moveChirp(move({ byChild: false, captures: 2 }))).toBe('pleased')
    expect(moveChirp(move({ byChild: false, crowns: true }))).toBe('pleased')
    expect(moveChirp(move({ byChild: false, captures: 1 }))).toBeNull()
  })

  it('is a good sport when the child wins, and quiet when the child loses or draws', () => {
    expect(moveChirp(move({ captures: 1, outcome: 'childWins' }))).toBe('goodSport')
    expect(moveChirp(move({ byChild: false, captures: 3, outcome: 'childLoses' }))).toBeNull()
    expect(moveChirp(move({ captures: 1, outcome: 'draw' }))).toBeNull()
  })
})

describe('childOutcome', () => {
  it('reads a result from the child\'s side', () => {
    expect(childOutcome({ kind: 'won', winner: 'dark' }, 'dark')).toBe('childWins')
    expect(childOutcome({ kind: 'won', winner: 'white' }, 'black')).toBe('childLoses')
    expect(childOutcome({ kind: 'draw' }, 'dark')).toBe('draw')
    expect(childOutcome({ kind: 'playing' }, 'white')).toBe('playing')
  })
})

describe('hmmReply', () => {
  it('picks one of the early replies, never the first, where Pip says the thinking line', () => {
    for (const r of [0, 0.34, 0.67, 0.9999]) expect(HMM_REPLIES).toContain(hmmReply(r))
    expect(new Set([0, 0.5, 0.9999].map(hmmReply)).size).toBe(3)
  })
})

describe('chirperOf', () => {
  it('leaves Wise Owl quiet', () => {
    expect(chirperOf('sloth')).toBe('sloth')
    expect(chirperOf('fox')).toBe('fox')
    expect(chirperOf('owl')).toBeNull()
  })
})

describe('chirp files', () => {
  it('are named by animal and chirp', () => {
    expect(chirpFileKey('sloth', 'goodSport')).toBe('sloth.goodSport')
  })

  it('exist for every animal and chirp, as a missing one is silent', () => {
    const missing = CHIRPERS.flatMap((chirper) => CHIRP_KINDS.map((chirp) => chirpFileKey(chirper, chirp))).filter((key) => !existsSync(new URL(`../voice/chirps/${key}.mp3`, import.meta.url)))
    expect(missing).toEqual([])
  })

  it('stray within the spread either way', () => {
    expect(strayed(100, 0.1, 0)).toBeCloseTo(90)
    expect(strayed(100, 0.1, 0.5)).toBeCloseTo(100)
    expect(strayed(100, 0.1, 0.9999)).toBeLessThan(110)
  })
})
