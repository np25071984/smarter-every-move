// Lines Pip would say on every move of a game: spoken once a game, then only shown (docs/SPEC.md §6).

import type { LineKey } from '../i18n/text'

const EVERY_MOVE = (key: LineKey): boolean => key === 'practice.yourTurn' || key.startsWith('practice.thinking.')

/** Whether Pip says `key` aloud, given the lines already said aloud this game; every other line is always said. */
export const speaksAloud = (key: LineKey, said: ReadonlySet<LineKey>): boolean => !EVERY_MOVE(key) || !said.has(key)
