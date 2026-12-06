// Keeps the profiles, progress and settings in localStorage on this device; nothing leaves the browser (docs/SPEC.md §5).

import { addProfile, mustAsk, parseProfiles, playing, removeProfile, serializeProfiles, setProgress, type Profile, type Profiles } from '../progress/profiles'
import { parseProgress, serializeProgress, type Progress } from '../progress/progress'
import { parseSettings, type Settings } from '../progress/settings'
import { keyMoves, PLAYING_KEY, PROFILES_KEY, PROGRESS_KEY, SETTINGS_KEY } from '../progress/keys'

/** The progress kept while there are no profiles; the first profile takes it over. */
const KEY = PROGRESS_KEY
/** Who is playing, in sessionStorage, so the question comes again on the next visit but not on a reload. */
const PICKED_KEY = PLAYING_KEY

/**
 * What storage refused to keep, as in a private window that blocks it or a full one. Reads take it first,
 * so the child plays on, and what they do lasts until the page closes.
 */
const kept = new Map<string, string | null>()

function read(storage: () => Storage, key: string): string | null {
  if (kept.has(key)) return kept.get(key)!
  try {
    return storage().getItem(key)
  } catch {
    return null
  }
}

/** Writes `value`, or removes the key for null; false when storage refused, and the value is kept in memory instead. */
function write(storage: () => Storage, key: string, value: string | null): boolean {
  try {
    if (value === null) storage().removeItem(key)
    else storage().setItem(key, value)
    kept.delete(key)
    return true
  } catch {
    kept.set(key, value)
    return false
  }
}

const local = () => localStorage
const session = () => sessionStorage

/** Copies what was stored under the old names; an old key goes only once its copy is stored. */
function moveKeys(storage: () => Storage, keys: readonly string[]): void {
  for (const { from, to, value } of keyMoves(keys, key => read(storage, key))) {
    if (write(storage, to, value)) write(storage, from, null)
  }
}

moveKeys(local, [KEY, PROFILES_KEY, SETTINGS_KEY])
moveKeys(session, [PICKED_KEY])

export const loadProfiles = (): Profiles => parseProfiles(read(local, PROFILES_KEY))
const saveProfiles = (profiles: Profiles): boolean => write(local, PROFILES_KEY, serializeProfiles(profiles))
const picked = (): string | null => read(session, PICKED_KEY)

/** The child playing now, or null when there are no profiles or nobody has picked yet. */
export const currentProfile = (): Profile | null => playing(loadProfiles(), picked())

/** Whether the site must ask who is playing before showing anything else. */
export const mustAskWhoIsPlaying = (): boolean => mustAsk(loadProfiles(), picked())

export const pickProfile = (id: string): void => void write(session, PICKED_KEY, id)

/** Adds a child and makes them the one playing; the first profile takes over the progress kept so far. */
export function createProfile(name: string, animal: string): Profile | null {
  const { profiles, added } = addProfile(loadProfiles(), name, animal, parseProgress(read(local, KEY)))
  if (!added) return null
  // The old progress goes only once the profile holding it is safely stored.
  if (saveProfiles(profiles) && profiles.list.length === 1) write(local, KEY, null)
  pickProfile(added.id)
  return added
}

/** Deletes a child and everything they have done. */
export function deleteProfile(id: string): void {
  saveProfiles(removeProfile(loadProfiles(), id))
  if (picked() === id) write(session, PICKED_KEY, null)
}

/** The playing child's progress, or the progress kept without profiles. */
export function loadProgress(): Progress {
  return currentProfile()?.progress ?? parseProgress(read(local, KEY))
}

export function updateProgress(change: (p: Progress) => Progress): Progress {
  const profiles = loadProfiles()
  const child = playing(profiles, picked())
  const next = change(child?.progress ?? parseProgress(read(local, KEY)))
  if (child) saveProfiles(setProgress(profiles, child.id, next))
  else write(local, KEY, serializeProgress(next))
  return next
}

export const loadSettings = (): Settings => parseSettings(read(local, SETTINGS_KEY))

export const saveSettings = (settings: Settings): void => void write(local, SETTINGS_KEY, JSON.stringify(settings))
