import { describe, expect, it } from 'vitest'
import { completeLesson, dailyCardTarget, emptyProgress, firstNotDone, morePuzzle, nextLevel, parseProgress, puzzleOfTheDay, recordWin, serializeProgress, solvePuzzle } from './progress'

describe('progress', () => {
  it('records each lesson and puzzle once and counts wins', () => {
    let p = completeLesson(completeLesson(emptyProgress(), 'board'), 'board')
    p = solvePuzzle(p, 'p01')
    p = recordWin(recordWin(p, 'fox'), 'fox')
    expect(p).toEqual({ lessons: ['board'], puzzles: ['p01'], wins: { sloth: 0, fox: 2, owl: 0 }, daily: null })
  })

  it('survives a round trip and damaged storage', () => {
    const p = puzzleOfTheDay(recordWin(completeLesson(emptyProgress(), 'board'), 'owl'), ['p01'], '2026-12-05')
    expect(parseProgress(serializeProgress(p))).toEqual(p)
    expect(parseProgress(null)).toEqual(emptyProgress())
    expect(parseProgress('{oops')).toEqual(emptyProgress())
    expect(parseProgress('{"lessons":["a",3],"wins":{"fox":-1,"owl":2}}')).toEqual({ lessons: ['a'], puzzles: [], wins: { sloth: 0, fox: 0, owl: 2 }, daily: null })
    expect(parseProgress('{"daily":{"date":"2026-12-05"}}').daily).toBeNull()
    expect(parseProgress('{"daily":{"date":"2026-12-05","id":"p01"}}').daily).toEqual({ date: '2026-12-05', id: 'p01', solved: false })
  })

  it('suggests what comes next', () => {
    expect(firstNotDone(['a', 'b', 'c'], ['a', 'c'])).toBe('b')
    expect(firstNotDone(['a'], ['a'])).toBeNull()
    expect(nextLevel('sloth')).toBe('fox')
    expect(nextLevel('owl')).toBeNull()
  })

  it('keeps the puzzle of the day for the day, then moves to the first unsolved', () => {
    const ids = ['p01', 'p02', 'p03']
    let p = puzzleOfTheDay(emptyProgress(), ids, '2026-12-05')
    expect(p.daily).toEqual({ date: '2026-12-05', id: 'p01', solved: false })
    p = solvePuzzle(solvePuzzle(p, 'p01'), 'p02')
    expect(puzzleOfTheDay(p, ids, '2026-12-05').daily).toEqual({ date: '2026-12-05', id: 'p01', solved: true })
    expect(puzzleOfTheDay(p, ids, '2026-12-06').daily).toEqual({ date: '2026-12-06', id: 'p03', solved: false })
  })

  it('cycles the puzzle of the day once every puzzle is solved', () => {
    const ids = ['p01', 'p02']
    const p = { ...emptyProgress(), puzzles: ids, daily: { date: '2026-12-05', id: 'p02', solved: true } }
    expect(puzzleOfTheDay(p, ids, '2026-12-06').daily).toEqual({ date: '2026-12-06', id: 'p01', solved: false })
    expect(puzzleOfTheDay({ ...p, daily: null }, ids, '2026-12-06').daily?.id).toBe('p01')
  })

  it('never runs out of more puzzles', () => {
    const ids = ['p01', 'p02', 'p03']
    const fresh = emptyProgress()
    expect(morePuzzle(fresh, ids, 'p01')).toBe('p02')
    expect(morePuzzle(solvePuzzle(fresh, 'p02'), ids, 'p01')).toBe('p03')
    expect(morePuzzle({ ...fresh, puzzles: ids }, ids, 'p03')).toBe('p01')
  })

  it('leads the card to the puzzle of the day, then past it once solved', () => {
    const ids = ['p01', 'p02', 'p03']
    const p = puzzleOfTheDay(emptyProgress(), ids, '2026-12-05')
    expect(dailyCardTarget(p, ids)).toBe('p01')
    expect(dailyCardTarget(solvePuzzle(p, 'p01'), ids)).toBe('p02')
    expect(dailyCardTarget(solvePuzzle(solvePuzzle(p, 'p01'), 'p02'), ids)).toBe('p03')
  })

  it('keeps an unsolved puzzle of the day for its own card', () => {
    const ids = ['p01', 'p02', 'p03']
    const p = puzzleOfTheDay(emptyProgress(), ids, '2026-12-05')
    expect(morePuzzle(p, ids, 'p02')).toBe('p03')
    expect(morePuzzle(solvePuzzle(p, 'p01'), ids, 'p02')).toBe('p03')
    expect(morePuzzle(solvePuzzle(p, 'p02'), ids, 'p02')).toBe('p03')
  })
})