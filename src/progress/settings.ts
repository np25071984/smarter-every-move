// The sound switches, kept in the browser beside the progress (docs/VISION.md §4.8).

export interface Settings {
  /** The board's sounds. */
  sounds: boolean
  /** Pip's voice. */
  voice: boolean
}

export const defaultSettings = (): Settings => ({ sounds: true, voice: true })

export function parseSettings(text: string | null): Settings {
  const settings = defaultSettings()
  if (!text) return settings
  try {
    const data: unknown = JSON.parse(text)
    if (typeof data !== 'object' || data === null) return settings
    const record = data as Record<string, unknown>
    if (typeof record.sounds === 'boolean') settings.sounds = record.sounds
    if (typeof record.voice === 'boolean') settings.voice = record.voice
  } catch {
    // A damaged entry falls back to the defaults.
  }
  return settings
}
