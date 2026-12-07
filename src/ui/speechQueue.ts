// What a new request for Pip's voice does to the line playing (docs/SPEC.md §6, docs/IMPLEMENTATION.md §7).

/**
 * - `start`: plays at once, stopping whatever plays.
 * - `wait`: waits for the line playing to end, in place of any lines already waiting.
 * - `keep`: says nothing and lets the line playing finish; lines waiting are dropped.
 * - `stop`: says nothing and stops whatever plays.
 */
export type SpeechStep = 'start' | 'wait' | 'keep' | 'stop'

/** `now` is a tap on Pip, which cuts in; nothing else does. */
export function speechStep(request: { playing: boolean; lines: number; voiceOn: boolean; now: boolean }): SpeechStep {
  const { playing, lines, voiceOn, now } = request
  if (!voiceOn || lines === 0) return playing && !now ? 'keep' : 'stop'
  return playing && !now ? 'wait' : 'start'
}

/** Characters a slow voice says per second, and the slack on top, for `lineLimitMs`. */
const CHARS_PER_SECOND = 8
const SLACK_MS = 3000

/** How long one line may play before Pip moves on: some browsers never report a line's end, and Pip would otherwise wait forever. */
export const lineLimitMs = (text: string): number => Math.round((text.length / CHARS_PER_SECOND) * 1000) + SLACK_MS