// The board's sounds, made in the browser with Web Audio, the opponents' chirps, and the sound switches (docs/IMPLEMENTATION.md §7).

import { loadSettings, saveSettings } from '../app/storage'
import type { Settings } from '../progress/settings'
import { chirpFileKey, strayed, type Chirp, type Chirper } from './opponentChirp'

export type { Chirp, Chirper }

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

export const soundNames = (): Sound[] => Object.keys(SOUNDS) as Sound[]

let context: AudioContext | null = null

/** The shared context, made on the first sound, which always follows a tap; null when sounds are off or Web Audio fails. */
function audio(): AudioContext | null {
  if (!settings.sounds) return null
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') void context.resume()
  } catch {
    return null
  }
  return context
}

export function playSound(sound: Sound): void {
  const ctx = audio()
  if (!ctx) return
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

/** Each chirp's loudness, as a fraction of `CHIRP_FILE_VOLUME`: the "hmm" is softest, as it comes while the child watches the board. */
const CHIRP_VOLUMES: Record<Chirp, number> = { dismayed: 1, pleased: 1, thinking: 0.45, goodSport: 1 }

/** The generated chirps, by `chirpFileKey`: every `src/voice/chirps/<chirper>.<chirp>.mp3`. */
const CHIRP_FILES: Record<string, string> = Object.fromEntries(
  Object.entries(import.meta.glob('../voice/chirps/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>).map(([path, url]) => [
    path.slice(path.lastIndexOf('/') + 1, -'.mp3'.length),
    url,
  ]),
)

/** Gain of a generated chirp, below the board's sounds and Pip's voice. */
const CHIRP_FILE_VOLUME = 0.5
/** How far a generated chirp's speed, and with it its pitch, may stray, as a fraction. */
const CHIRP_FILE_SPREAD = 0.04

/** Each file decoded once, on its first chirp; null when it fails to load. */
const decoded = new Map<string, Promise<AudioBuffer | null>>()

function chirpBuffer(ctx: AudioContext, url: string): Promise<AudioBuffer | null> {
  let buffer = decoded.get(url)
  if (!buffer) {
    buffer = fetch(url)
      .then((res) => res.arrayBuffer())
      .then((bytes) => ctx.decodeAudioData(bytes))
      .catch(() => null)
    decoded.set(url, buffer)
  }
  return buffer
}

/** Plays an animal's chirp from its generated file; silent when the file fails to load. */
export function playChirp(chirper: Chirper, chirp: Chirp): void {
  const ctx = audio()
  const url = CHIRP_FILES[chirpFileKey(chirper, chirp)]
  if (!ctx || !url) return
  void chirpBuffer(ctx, url).then((buffer) => {
    if (!buffer) return
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = strayed(1, CHIRP_FILE_SPREAD, Math.random())
    const gain = ctx.createGain()
    gain.gain.value = CHIRP_FILE_VOLUME * CHIRP_VOLUMES[chirp]
    source.connect(gain).connect(ctx.destination)
    source.start()
  })
}
