import { describe, expect, it } from 'vitest'
import { labels, lines } from '../i18n/en'
import { fromDiagram, parseSquare, squareAt, START_DIAGRAM } from '../rules/board'
import { applyMove, legalMoves } from '../rules/moves'
import { LESSONS } from './catalog'
import { afterStep, boardAt, goalReached, touchReached } from './lessons'

describe('a step answered or explained', () => {
  it('leads to the next step, and the last one to the lesson\'s end', () => {
    expect(afterStep(0, 3)).toBe('next')
    expect(afterStep(1, 3)).toBe('next')
    expect(afterStep(2, 3)).toBe('done')
    expect(afterStep(0, 1)).toBe('done')
  })
})

describe('the lessons', () => {
  it('have unique ids and texts that exist', () => {
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length)
    for (const lesson of LESSONS) {
      expect(labels[lesson.title]).toBeTruthy()
      expect(labels[lesson.about]).toBeTruthy()
      for (const step of lesson.steps) {
        expect(lines[step.text]).toBeTruthy()
        if (step.task) expect(lines[step.task.hint]).toBeTruthy()
        if (step.touch) expect(lines[step.touch.hint]).toBeTruthy()
      }
    }
  })

  for (const lesson of LESSONS) {
    it(`“${lesson.id}” shows a board at every step and every task can be done`, () => {
      lesson.steps.forEach((step, i) => {
        const pos = fromDiagram(boardAt(lesson, i), 'dark')
        for (const sq of step.highlight ?? []) expect(() => parseSquare(sq)).not.toThrow()
        for (const sq of step.glow ?? []) expect(fromDiagram(boardAt(lesson, i)).board[parseSquare(sq)], `step ${i + 1} glows ${sq}`).not.toBeNull()
        expect(step.task && step.touch, `step ${i + 1} asks for one thing`).toBeFalsy()
        if (step.touch) {
          // Some squares are right and some wrong, so the tap teaches something.
          const right = Array.from({ length: 64 }, (_, sq) => sq).filter((sq) => touchReached(step.touch!.want, pos, sq))
          expect(right.length, `step ${i + 1}`).toBeGreaterThan(0)
          expect(right.length, `step ${i + 1}`).toBeLessThan(64)
        }
        if (!step.task) return
        const moves = legalMoves(pos)
        const reaching = moves.filter((m) => goalReached(step.task!.goal, pos, m, applyMove(pos, m)))
        expect(reaching.length, `step ${i + 1}`).toBeGreaterThan(0)
      })
    })
  }
})

describe('a square to tap', () => {
  const start = fromDiagram(START_DIAGRAM)

  it('tells an empty dark square from a taken one, and a light square from a dark one', () => {
    // a4, a light square, has no name in checkers: parseSquare takes dark squares only.
    expect(touchReached('emptyDark', start, parseSquare('b4'))).toBe(true)
    expect(touchReached('emptyDark', start, parseSquare('a3'))).toBe(false)
    expect(touchReached('emptyDark', start, squareAt(4, 0))).toBe(false)
    expect(touchReached('light', start, squareAt(4, 0))).toBe(true)
    expect(touchReached('light', start, parseSquare('b4'))).toBe(false)
  })
})
