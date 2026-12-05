// Keeps progress in localStorage on this device; nothing leaves the browser (docs/VISION.md §4.5).

import { parseProgress, serializeProgress, type Progress } from '../progress/progress'

const KEY = 'beatiful-mind.progress'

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
