import { describe, expect, it } from 'vitest'
import { keyMoves, PROFILES_KEY, PROGRESS_KEY } from './keys'

const from = (entries: Record<string, string>) => (key: string) => entries[key] ?? null

describe('keyMoves', () => {
  it('copies what only the old key holds', () => {
    expect(keyMoves([PROFILES_KEY, PROGRESS_KEY], from({ 'beatiful-mind.profiles': 'p' }))).toEqual([
      { from: 'beatiful-mind.profiles', to: 'smarter-every-move.profiles', value: 'p' },
    ])
  })

  it('leaves a key that already holds a value', () => {
    expect(keyMoves([PROFILES_KEY], from({ 'beatiful-mind.profiles': 'old', 'smarter-every-move.profiles': 'new' }))).toEqual([])
  })

  it('moves nothing when nothing was stored', () => {
    expect(keyMoves([PROFILES_KEY, PROGRESS_KEY], from({}))).toEqual([])
  })
})
