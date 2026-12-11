// Prints every line of Pip's: its file name, when Pip says it, and whether its file exists (docs/DEVELOPMENT.md, "Pip's voice").
// Usage: npm run voice-script > voice-script.md

import { existsSync } from 'node:fs'
import { labels, lines, type LineKey } from '../src/i18n/en'
import { CHESS_LESSONS } from '../src/chess/lessonCatalog'
import { LESSONS } from '../src/lessons/catalog'

const WHEN: [prefix: string, when: string][] = [
  ['home.', 'On the home page, greeting the child.'],
  ['profiles.', 'On “Who is playing?” and the new player form.'],
  ['lessons.', 'On a game’s lesson list, with a button for what to do next.'],
  ['practice.pick.', 'On the list of opponents, pointing to the first friend not yet beaten, with a button to play them.'],
  ['praise.', 'After a right move in a lesson or a puzzle; one is picked at random.'],
  ['oops.', 'When the child taps a piece that can’t be played.'],
  ['practice.thinking.', 'While the opponent picks its move.'],
  ['practice.won.', 'When the child wins a game.'],
  ['practice.lost.', 'When the child loses a game; comforting, never sad.'],
  ['practice.careful.', 'Before a move that gives a piece away, against an opponent Pip watches over; the board marks the danger.'],
  ['chess.freeCapture', 'In place of a quiet move against Sleepy Sloth, which is not played, when a piece could be captured for free; nothing on the board shows which.'],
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
      const touchHint = (s: (typeof lesson.steps)[number]) => ('touch' in s ? s.touch?.hint : undefined)
      const index = lesson.steps.findIndex((s) => s.text === key || s.task?.hint === key || touchHint(s) === key)
      if (index < 0) continue
      const step = lesson.steps[index]!
      const touch = 'touch' in step && step.touch
      const kind =
        step.task?.hint === key ? 'hint after a wrong move' : touchHint(step) === key ? 'hint after a wrong tap' : step.task ? 'asks the child to move' : touch ? 'asks the child to tap a square' : 'explains'
      return `${game} ${i + 1}, “${labels[lesson.title]}”, step ${index + 1}: ${kind}.`
    }
  }
  return WHEN.find(([prefix]) => key.startsWith(prefix))?.[1] ?? ''
}

const keys = Object.keys(lines) as LineKey[]
const recorded = keys.filter((k) => existsSync(new URL(`../src/voice/en/${k}.m4a`, import.meta.url)))
console.log(`# Pip's lines (English)\n`)
console.log(`${keys.length} lines, ${recorded.length} recorded. Each line is its own file, named as in the first column.\n`)
console.log('| File | Line | When Pip says it | Recorded |')
console.log('|---|---|---|---|')
for (const key of keys) console.log(`| ${key}.m4a | ${lines[key]} | ${when(key)} | ${recorded.includes(key) ? 'yes' : ''} |`)
