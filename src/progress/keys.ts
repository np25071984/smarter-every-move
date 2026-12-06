// The names the site stores under, and the move from the names it stored under before the repository was renamed.

const OLD_PREFIX = 'beatiful-mind.'
const PREFIX = 'smarter-every-move.'

export const PROGRESS_KEY = `${PREFIX}progress`
export const PROFILES_KEY = `${PREFIX}profiles`
export const SETTINGS_KEY = `${PREFIX}settings`
export const PLAYING_KEY = `${PREFIX}playing`

export interface KeyMove {
  from: string
  to: string
  value: string
}

/** For each key, the old key's value to copy across, when the old key holds one and the key itself holds none. */
export function keyMoves(keys: readonly string[], stored: (key: string) => string | null): KeyMove[] {
  return keys.flatMap(to => {
    const from = OLD_PREFIX + to.slice(PREFIX.length)
    const value = stored(from)
    return value !== null && stored(to) === null ? [{ from, to, value }] : []
  })
}
