// What a child has done, kept in the browser (docs/VISION.md §4.5). Pure: the app reads and writes the stored text.

import { LEVELS, type LevelId } from '../ai/levels'

export interface Progress {
  lessons: string[]
  puzzles: string[]
  wins: Record<LevelId, number>
}

export const emptyProgress = (): Progress => ({ lessons: [], puzzles: [], wins: { sloth: 0, fox: 0, owl: 0 } })

const addOnce = (list: readonly string[], id: string): string[] => (list.includes(id) ? [...list] : [...list, id])

export const completeLesson = (p: Progress, id: string): Progress => ({ ...p, lessons: addOnce(p.lessons, id) })
export const solvePuzzle = (p: Progress, id: string): Progress => ({ ...p, puzzles: addOnce(p.puzzles, id) })
export const recordWin = (p: Progress, level: LevelId): Progress => ({ ...p, wins: { ...p.wins, [level]: p.wins[level] + 1 } })

/** The first id of `ids` not yet done, or null when all are. */
export const firstNotDone = (ids: readonly string[], done: readonly string[]): string | null => ids.find((id) => !done.includes(id)) ?? null

/** The level after `level`, to suggest once the child has beaten it; null after the last. */
export function nextLevel(level: LevelId): LevelId | null {
  const i = LEVELS.findIndex((l) => l.id === level)
  return LEVELS[i + 1]?.id ?? null
}

/** Reads stored progress, keeping whatever is valid and dropping the rest, so a damaged entry never breaks the site. */
export function parseProgress(text: string | null): Progress {
  const progress = emptyProgress()
  if (!text) return progress
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return progress
  }
  if (typeof data !== 'object' || data === null) return progress
  const record = data as Record<string, unknown>
  const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])
  progress.lessons = strings(record.lessons)
  progress.puzzles = strings(record.puzzles)
  const wins = record.wins
  if (typeof wins === 'object' && wins !== null) {
    for (const level of LEVELS) {
      const n = (wins as Record<string, unknown>)[level.id]
      if (typeof n === 'number' && Number.isInteger(n) && n >= 0) progress.wins[level.id] = n
    }
  }
  return progress
}

export const serializeProgress = (p: Progress): string => JSON.stringify(p)