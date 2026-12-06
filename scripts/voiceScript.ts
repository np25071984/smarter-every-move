// Prints every line of Pip's: its file name, when Pip says it, how it is delivered, and whether its file exists (docs/DEVELOPMENT.md, "Pip's voice").
// Usage: npm run voice-script > voice-script.md

import { existsSync } from 'node:fs'
import { labels, lines, type LineKey } from '../src/i18n/en'
import { CHESS_LESSONS } from '../src/chess/lessonCatalog'
import { LESSONS } from '../src/lessons/catalog'
import { styleFor } from './voiceDirections'

const WHEN: [prefix: string, when: string][] = [
  ['home.', 'On the home page, greeting the child.'],
  ['praise.', 'After a right move in a lesson or a puzzle; one is picked at random.'],
  ['oops.', 'When the child taps a piece that can’t be played.'],
  ['practice.thinking.', 'While the opponent picks its move.'],
  ['practice.won.', 'When the child wins a game.'],
  ['practice.lost.', 'When the child loses a game; comforting, never sad.'],
  ['practice.careful.', 'Before a move that gives a piece away, against an opponent Pip watches over; the board marks the danger.'],
  ['chess.puzzle.', 'While the child solves a chess puzzle: its goal.'],
  ['chess.help.', 'When the child taps Help in a chess game: the move Pip suggests, and why.'],
  ['chess.hello', 'On the chess home page, greeting the child.'],
  ['chess.', 'During a chess game.'],
  ['help.', 'When the child taps Help in a game: the move Pip suggests, and why.'],
  ['practice.', 'During a practice game.'],
  ['puzzle.', 'While the child solves a puzzle.'],
  ['lesson.complete', 'At the end of every lesson.'],
]

function when(key: LineKey): string {
  for (const [game, lessons] of [['Lesson', LESSONS], ['Chess lesson', CHESS_LESSONS]] as const) {
    for (const [i, lesson] of lessons.entries()) {
      const index = lesson.steps.findIndex((s) => s.text === key || s.task?.hint === key)
      if (index < 0) continue
      const step = lesson.steps[index]!
      const kind = step.task?.hint === key ? 'hint after a wrong move' : step.task ? 'asks the child to move' : 'explains'
      return `${game} ${i + 1}, “${labels[lesson.title]}”, step ${index + 1}: ${kind}.`
    }
  }
  return WHEN.find(([prefix]) => key.startsWith(prefix))?.[1] ?? ''
}

const keys = Object.keys(lines) as LineKey[]
const recorded = keys.filter((k) => existsSync(new URL(`../src/voice/en/${k}.m4a`, import.meta.url)))
console.log(`# Pip's lines (English)\n`)
console.log(`${keys.length} lines, ${recorded.length} recorded. Each line is its own file, named as in the first column.\n`)
console.log('| File | Line | When Pip says it | Delivery | Recorded |')
console.log('|---|---|---|---|---|')
for (const key of keys) console.log(`| ${key}.m4a | ${lines[key]} | ${when(key)} | ${styleFor(key)} | ${recorded.includes(key) ? 'yes' : ''} |`)
