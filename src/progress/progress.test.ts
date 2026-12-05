import { describe, expect, it } from 'vitest'
import { completeLesson, emptyProgress, firstNotDone, nextLevel, parseProgress, recordWin, serializeProgress, solvePuzzle } from './progress'

describe('progress', () => {
  it('records each lesson and puzzle once and counts wins', () => {
    let p = completeLesson(completeLesson(emptyProgress(), 'board'), 'board')
    p = solvePuzzle(p, 'p01')
    p = recordWin(recordWin(p, 'fox'), 'fox')
    expect(p).toEqual({ lessons: ['board'], puzzles: ['p01'], wins: { sloth: 0, fox: 2, owl: 0 } })
  })

  it('survives a round trip and damaged storage', () => {
    const p = recordWin(completeLesson(emptyProgress(), 'board'), 'owl')
    expect(parseProgress(serializeProgress(p))).toEqual(p)
    expect(parseProgress(null)).toEqual(emptyProgress())
    expect(parseProgress('{oops')).toEqual(emptyProgress())
    expect(parseProgress('{"lessons":["a",3],"wins":{"fox":-1,"owl":2}}')).toEqual({ lessons: ['a'], puzzles: [], wins: { sloth: 0, fox: 0, owl: 2 } })
  })

  it('suggests what comes next', () => {
    expect(firstNotDone(['a', 'b', 'c'], ['a', 'c'])).toBe('b')
    expect(firstNotDone(['a'], ['a'])).toBeNull()
    expect(nextLevel('sloth')).toBe('fox')
    expect(nextLevel('owl')).toBeNull()
  })
})
