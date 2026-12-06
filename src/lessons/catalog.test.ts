import { describe, expect, it } from 'vitest'
import { labels, lines } from '../i18n/en'
import { fromDiagram, parseSquare } from '../rules/board'
import { applyMove, legalMoves } from '../rules/moves'
import { LESSONS } from './catalog'
import { boardAt, goalReached } from './lessons'

describe('the lessons', () => {
  it('have unique ids and texts that exist', () => {
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length)
    for (const lesson of LESSONS) {
      expect(labels[lesson.title]).toBeTruthy()
      expect(labels[lesson.about]).toBeTruthy()
      for (const step of lesson.steps) {
        expect(lines[step.text]).toBeTruthy()
        if (step.task) expect(lines[step.task.hint]).toBeTruthy()
      }
    }
  })

  for (const lesson of LESSONS) {
    it(`“${lesson.id}” shows a board at every step and every task can be done`, () => {
      lesson.steps.forEach((step, i) => {
        const pos = fromDiagram(boardAt(lesson, i), 'dark')
        for (const sq of step.highlight ?? []) expect(() => parseSquare(sq)).not.toThrow()
        if (!step.task) return
        const moves = legalMoves(pos)
        const reaching = moves.filter((m) => goalReached(step.task!.goal, pos, m, applyMove(pos, m)))
        expect(reaching.length, `step ${i + 1}`).toBeGreaterThan(0)
      })
    })
  }
})
