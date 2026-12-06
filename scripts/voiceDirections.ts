// How Pip delivers each line: the style the speech model is given (docs/DEVELOPMENT.md, "Pip's voice").

import { CHESS_LESSONS } from '../src/chess/lessonCatalog'
import { LESSONS } from '../src/lessons/catalog'
import type { LineKey } from '../src/i18n/en'

/** The voice every line is spoken in: Gemini's prebuilt "Puck", picked by ear. */
export const VOICE = 'Puck'
export const MODEL = 'gemini-3.8-flash-tts'

const BY_PREFIX: [prefix: string, style: string][] = [
  ['home.', 'warm and cheerful'],
  ['profiles.', 'warm and cheerful'],
  ['lessons.', 'warm and cheerful'],
  ['praise.', 'excited and proud'],
  ['oops.', 'kind and patient'],
  ['practice.thinking.', 'playful, a little mysterious'],
  ['practice.won.', 'excited and happy'],
  ['practice.lost.', 'warm and comforting'],
  ['practice.draw', 'cheerful and friendly'],
  ['practice.careful.', 'gentle and caring, a friendly warning'],
  ['help.', 'warm and encouraging, sharing a good idea'],
  ['chess.oops.', 'kind and patient'],
  ['chess.help.', 'warm and encouraging, sharing a good idea'],
  ['chess.check', 'alert but calm, a friendly warning'],
  ['chess.promote', 'excited and curious'],
  ['chess.draw.', 'cheerful and friendly'],
  ['chess.puzzle.', 'curious and inviting'],
  ['chess.hello', 'warm and cheerful'],
  ['practice.', 'cheerful and friendly'],
  ['puzzle.wrong', 'kind and patient'],
  ['puzzle.good', 'pleased and encouraging'],
  ['puzzle.solved', 'excited and proud'],
  ['puzzle.', 'curious and inviting'],
  ['lesson.complete', 'excited and happy'],
]

/** The delivery for a line: a lesson's hint is encouraging, its task inviting, its explanation clear; the rest by key. */
export function styleFor(key: LineKey): string {
  for (const lesson of [...LESSONS, ...CHESS_LESSONS]) {
    for (const step of lesson.steps) {
      const touch = 'touch' in step ? step.touch : undefined
      if (step.task?.hint === key || touch?.hint === key) return 'kind and encouraging'
      if (step.text === key) return step.task || touch ? 'friendly and inviting' : 'gentle and clear, like explaining to a young child'
    }
  }
  return BY_PREFIX.find(([prefix]) => key.startsWith(prefix))?.[1] ?? 'cheerful and friendly'
}