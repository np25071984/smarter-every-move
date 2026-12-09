// The children who share one browser, each with a picture, a name and their own progress (docs/SPEC.md §5).
// Pure: the app reads and writes the stored text and remembers which child is playing.

import { emptyProgress, parseProgress, type Progress } from './progress'

/** The pictures a child picks from; Pip's panda and the opponents' sloth, fox and owl are left out. */
export const ANIMALS = ['🐱', '🐶', '🐰', '🐻', '🐸', '🐯', '🦁', '🐨', '🐵', '🐧', '🐢', '🦄'] as const

/** The longest name a profile keeps. */
export const NAME_MAX = 12

export interface Profile {
  id: string
  name: string
  animal: string
  progress: Progress
}

/** The profiles, and the number the next one's id takes, so an id is never given twice, even after a delete. */
export interface Profiles {
  next: number
  list: Profile[]
}

export const noProfiles = (): Profiles => ({ next: 1, list: [] })

/** A typed name tidied: spaces trimmed and joined, cut to `NAME_MAX` characters. */
export const cleanName = (name: string): string => [...name.trim().replace(/\s+/g, ' ')].slice(0, NAME_MAX).join('').trim()

/** The animals no profile has yet, else all of them, so a new child always has a choice. */
export function freeAnimals(profiles: Profiles): string[] {
  const free = ANIMALS.filter((a) => !profiles.list.some((p) => p.animal === a))
  return free.length > 0 ? free : [...ANIMALS]
}

/**
 * Adds a child. The first profile takes `stored`, the progress kept before there were profiles,
 * so a child who played before keeps what they did. An empty name adds nothing.
 */
export function addProfile(profiles: Profiles, name: string, animal: string, stored: Progress): { profiles: Profiles; added: Profile | null } {
  const clean = cleanName(name)
  if (!clean) return { profiles, added: null }
  const added: Profile = { id: `p${profiles.next}`, name: clean, animal, progress: profiles.list.length === 0 ? stored : emptyProgress() }
  return { profiles: { next: profiles.next + 1, list: [...profiles.list, added] }, added }
}

export const removeProfile = (profiles: Profiles, id: string): Profiles => ({ ...profiles, list: profiles.list.filter((p) => p.id !== id) })

export const setProgress = (profiles: Profiles, id: string, progress: Progress): Profiles => ({
  ...profiles,
  list: profiles.list.map((p) => (p.id === id ? { ...p, progress } : p)),
})

/** The child playing: the only profile, else the one picked this visit; null when there are none or nobody has picked yet. */
export function playing(profiles: Profiles, picked: string | null): Profile | null {
  if (profiles.list.length === 1) return profiles.list[0]!
  return profiles.list.find((p) => p.id === picked) ?? null
}

/** Whether the site must ask who is playing before anything else. */
export const mustAsk = (profiles: Profiles, picked: string | null): boolean => profiles.list.length > 1 && playing(profiles, picked) === null

/** What Pip says on "Who is playing?": with nobody added yet there is no picture to tap. */
export const whoLine = (profiles: Profiles): 'profiles.who' | 'profiles.who.none' => (profiles.list.length > 0 ? 'profiles.who' : 'profiles.who.none')

const idNumber = (id: string): number => (/^p\d+$/.test(id) ? Number(id.slice(1)) : 0)

/** Reads stored profiles, keeping each valid one, so a damaged entry never breaks the site. */
export function parseProfiles(text: string | null): Profiles {
  if (!text) return noProfiles()
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return noProfiles()
  }
  if (typeof data !== 'object' || data === null) return noProfiles()
  const record = data as Record<string, unknown>
  const list: Profile[] = []
  for (const item of Array.isArray(record.list) ? record.list : []) {
    if (typeof item !== 'object' || item === null) continue
    const { id, name, animal, progress } = item as Record<string, unknown>
    if (typeof id !== 'string' || typeof name !== 'string' || typeof animal !== 'string' || !cleanName(name)) continue
    if (list.some((p) => p.id === id)) continue
    list.push({ id, name: cleanName(name), animal, progress: parseProgress(JSON.stringify(progress ?? null)) })
  }
  // The counter never falls behind an id in use, even if it was damaged.
  const stored = typeof record.next === 'number' && Number.isInteger(record.next) ? record.next : 1
  const next = Math.max(stored, 1, ...list.map((p) => idNumber(p.id) + 1))
  return { next, list }
}

export const serializeProfiles = (profiles: Profiles): string => JSON.stringify(profiles)
