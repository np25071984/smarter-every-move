// What a child has done, kept in the browser (docs/SPEC.md §5). Pure: the app reads and writes the stored text.

import { LEVELS, type LevelId } from '../ai/levels'

/** What a child has done in one game. */
export interface GameProgress {
  lessons: string[]
  puzzles: string[]
  wins: Record<LevelId, number>
  /** The puzzle of the day, its local date, `YYYY-MM-DD`, and whether it was solved that day. */
  daily: { date: string; id: string; solved: boolean } | null
}

export type GameId = 'checkers' | 'chess'

/** Checkers' progress at the top, where it was stored before chess, and chess's beside it. */
export interface Progress extends GameProgress {
  chess: GameProgress
}

const emptyGame = (): GameProgress => ({ lessons: [], puzzles: [], wins: { sloth: 0, fox: 0, owl: 0 }, daily: null })
export const emptyProgress = (): Progress => ({ ...emptyGame(), chess: emptyGame() })

/** One game's part of the progress. */
export const gameProgress = (p: Progress, game: GameId): GameProgress => (game === 'chess' ? p.chess : p)

/** Applies `change` to one game's part of the progress. */
export const changeGame = (p: Progress, game: GameId, change: (g: GameProgress) => GameProgress): Progress =>
  game === 'chess' ? { ...p, chess: change(p.chess) } : { ...p, ...change(p), chess: p.chess }

const addOnce = (list: readonly string[], id: string): string[] => (list.includes(id) ? [...list] : [...list, id])

export const completeLesson = <P extends GameProgress>(p: P, id: string): P => ({ ...p, lessons: addOnce(p.lessons, id) })
export const solvePuzzle = <P extends GameProgress>(p: P, id: string): P => ({
  ...p,
  puzzles: addOnce(p.puzzles, id),
  daily: p.daily?.id === id ? { ...p.daily, solved: true } : p.daily,
})
export const recordWin = <P extends GameProgress>(p: P, level: LevelId): P => ({ ...p, wins: { ...p.wins, [level]: p.wins[level] + 1 } })

/** The first id of `ids` not yet done, or null when all are. */
export const firstNotDone = (ids: readonly string[], done: readonly string[]): string | null => ids.find((id) => !done.includes(id)) ?? null

/** The lesson to offer after finishing `current`: the first not done after it, else the first not done before it, else null. */
export function nextNotDone(ids: readonly string[], done: readonly string[], current: string): string | null {
  const i = ids.indexOf(current) + 1
  return firstNotDone([...ids.slice(i), ...ids.slice(0, i)], [...done, current])
}

/** Today's puzzle: the one picked earlier today, else the first unsolved, else the one after the last day's. */
export function puzzleOfTheDay<P extends GameProgress>(p: P, ids: readonly string[], today: string): P {
  if (p.daily?.date === today && ids.includes(p.daily.id)) return p
  const id = firstNotDone(ids, p.puzzles) ?? ids[(ids.indexOf(p.daily?.id ?? '') + 1) % ids.length]!
  return { ...p, daily: { date: today, id, solved: false } }
}

/** The puzzle after `current`: the first unsolved one other than an unsolved puzzle of the day, else the next in order. */
export function morePuzzle(p: GameProgress, ids: readonly string[], current: string): string {
  const waiting = p.daily && !p.daily.solved ? p.daily.id : null
  const open = ids.find((id) => id !== current && id !== waiting && !p.puzzles.includes(id))
  return open ?? ids[(ids.indexOf(current) + 1) % ids.length]!
}

/** Where the puzzle of the day's card leads: the day's puzzle, or once it is solved, the next one. */
export function dailyCardTarget(p: GameProgress, ids: readonly string[]): string {
  if (!p.daily) return firstNotDone(ids, p.puzzles) ?? ids[0]!
  return p.daily.solved ? morePuzzle(p, ids, p.daily.id) : p.daily.id
}

/** What Pip offers to do next in a game: the next lesson until all are done, then today's puzzle, then a game. */
export type NextStep = { kind: 'lesson'; id: string; first: boolean } | { kind: 'puzzle' } | { kind: 'play' }

export function nextStep(p: GameProgress, lessonIds: readonly string[], puzzleSolvedToday: boolean): NextStep {
  const lesson = firstNotDone(lessonIds, p.lessons)
  if (lesson) return { kind: 'lesson', id: lesson, first: !lessonIds.some((id) => p.lessons.includes(id)) }
  return puzzleSolvedToday ? { kind: 'play' } : { kind: 'puzzle' }
}

/** The opponent to suggest: the first not yet beaten, or null once every one is. */
export const suggestedLevel = (p: GameProgress): LevelId | null => LEVELS.find((l) => p.wins[l.id] === 0)?.id ?? null

/** The level after `level`, to suggest once the child has beaten it; null after the last. */
export function nextLevel(level: LevelId): LevelId | null {
  const i = LEVELS.findIndex((l) => l.id === level)
  return LEVELS[i + 1]?.id ?? null
}

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])

/** Reads one game's part, keeping whatever is valid. */
function parseGame(data: unknown): GameProgress {
  const progress = emptyGame()
  if (typeof data !== 'object' || data === null) return progress
  const record = data as Record<string, unknown>
  progress.lessons = strings(record.lessons)
  progress.puzzles = strings(record.puzzles)
  const daily = record.daily as Record<string, unknown> | null | undefined
  if (typeof daily?.date === 'string' && typeof daily.id === 'string') progress.daily = { date: daily.date, id: daily.id, solved: daily.solved === true }
  const wins = record.wins
  if (typeof wins === 'object' && wins !== null) {
    for (const level of LEVELS) {
      const n = (wins as Record<string, unknown>)[level.id]
      if (typeof n === 'number' && Number.isInteger(n) && n >= 0) progress.wins[level.id] = n
    }
  }
  return progress
}

/** Reads stored progress, keeping whatever is valid and dropping the rest, so a damaged entry never breaks the site. */
export function parseProgress(text: string | null): Progress {
  if (!text) return emptyProgress()
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return emptyProgress()
  }
  const record = typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : {}
  return { ...parseGame(record), chess: parseGame(record.chess) }
}

export const serializeProgress = (p: Progress): string => JSON.stringify(p)
