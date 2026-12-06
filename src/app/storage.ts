// Keeps progress and settings in localStorage on this device; nothing leaves the browser (docs/VISION.md §4.5).

import { parseProgress, serializeProgress, type Progress } from '../progress/progress'
import { parseSettings, type Settings } from '../progress/settings'

const KEY = 'beatiful-mind.progress'
const SETTINGS_KEY = 'beatiful-mind.settings'

export function loadProgress(): Progress {
  try {
    return parseProgress(localStorage.getItem(KEY))
  } catch {
    // Storage can be blocked, as in some private windows: play on without saving.
    return parseProgress(null)
  }
}

export function updateProgress(change: (p: Progress) => Progress): Progress {
  const next = change(loadProgress())
  try {
    localStorage.setItem(KEY, serializeProgress(next))
  } catch {
    // As above: the child keeps playing, and progress lasts until the page closes.
  }
  return next
}


export function loadSettings(): Settings {
  try {
    return parseSettings(localStorage.getItem(SETTINGS_KEY))
  } catch {
    return parseSettings(null)
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    // Blocked storage: the switch holds until the page closes.
  }
}
