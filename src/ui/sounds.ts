// The board's sounds, made in the browser with Web Audio, and the sound switches (docs/IMPLEMENTATION.md §7).

import { loadSettings, saveSettings } from '../app/storage'
import type { Settings } from '../progress/settings'

let settings: Settings = loadSettings()
const listeners: ((s: Settings) => void)[] = []

export const currentSettings = (): Settings => settings

export function changeSettings(change: Partial<Settings>): void {
  settings = { ...settings, ...change }
  saveSettings(settings)
  for (const listener of listeners) listener(settings)
}

export const onSettingsChange = (listener: (s: Settings) => void): void => void listeners.push(listener)

export type Sound = 'move' | 'capture' | 'crown' | 'right' | 'wrong' | 'nudge' | 'win' | 'lose'

/** One note: [frequency in Hz, start in seconds, length in seconds]. */
type Note = [number, number, number]

const SOUNDS: Record<Sound, { wave: OscillatorType; volume: number; notes: Note[]; glide?: number }> = {
  // A soft wooden knock.
  move: { wave: 'triangle', volume: 0.35, notes: [[260, 0, 0.07]], glide: 0.7 },
  // A bubbly pop, rising.
  capture: { wave: 'sine', volume: 0.3, notes: [[520, 0, 0.12]], glide: 1.8 },
  crown: { wave: 'triangle', volume: 0.22, notes: [[523, 0, 0.1], [659, 0.09, 0.1], [784, 0.18, 0.1], [1047, 0.27, 0.25]] },
  right: { wave: 'sine', volume: 0.22, notes: [[659, 0, 0.1], [880, 0.1, 0.2]] },
  wrong: { wave: 'triangle', volume: 0.18, notes: [[330, 0, 0.12], [262, 0.13, 0.22]] },
  // A soft knock-knock: not a mistake, only "look at Next".
  nudge: { wave: 'sine', volume: 0.16, notes: [[587, 0, 0.06], [587, 0.11, 0.06]] },
  win: { wave: 'triangle', volume: 0.2, notes: [[523, 0, 0.12], [659, 0.12, 0.12], [784, 0.24, 0.12], [1047, 0.36, 0.4], [784, 0.36, 0.4], [659, 0.36, 0.4]] },
  lose: { wave: 'sine', volume: 0.18, notes: [[392, 0, 0.18], [330, 0.2, 0.18], [262, 0.4, 0.35]] },
}

let context: AudioContext | null = null

export function playSound(sound: Sound): void {
  if (!settings.sounds) return
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') void context.resume()
  } catch {
    return
  }
  const ctx = context
  const spec = SOUNDS[sound]
  const now = ctx.currentTime
  for (const [frequency, start, length] of spec.notes) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = spec.wave
    osc.frequency.setValueAtTime(frequency, now + start)
    if (spec.glide) osc.frequency.exponentialRampToValueAtTime(frequency * spec.glide, now + start + length)
    // A quick attack and a smooth fade, so no note clicks.
    gain.gain.setValueAtTime(0.0001, now + start)
    gain.gain.exponentialRampToValueAtTime(spec.volume, now + start + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + start + length)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now + start)
    osc.stop(now + start + length + 0.02)
  }
}
