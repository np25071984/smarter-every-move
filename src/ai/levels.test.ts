import { describe, expect, it } from 'vitest'
import { CHESS_LEVELS } from '../chess/levels'
import { LEVELS } from './levels'

describe('taking back a move', () => {
  it('is allowed against every opponent but Wise Owl, in both games', () => {
    for (const levels of [LEVELS, CHESS_LEVELS]) {
      expect(levels.filter((l) => !l.takeBack).map((l) => l.id)).toEqual(['owl'])
    }
  })
})
