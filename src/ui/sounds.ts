// The board's sounds, made in the browser with Web Audio, and the sound switches (docs/IMPLEMENTATION.md §7).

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

/** An animal's voice: every chirp's shape is scaled to it. */
export interface Timbre {
  wave: OscillatorType
  /** The pitch a shape's 1 stands for, in Hz. */
  base: number
  /** Seconds per beat of a shape. */
  beat: number
  /** Low-pass cutoff in Hz, softening the wave. */
  cutoff: number
  /** Vibrato depth as a fraction of the pitch, and its rate in Hz. */
  vibrato: number
  vibratoRate: number
  /** Peak gain, below the board's sounds and Pip's voice. */
  volume: number
  /** How far each chirp's pitch may stray, as a fraction, so none repeats exactly. */
  spread: number
  /** Seconds a syllable takes to swell in, and its fade runs on past its end. */
  attack: number
  tail: number
  /** Gain of breath noise under the tone, as a fraction of `volume`; 0 for none. */
  breath: number
}

export const TIMBRES: Record<Chirper, Timbre> = {
  // Low, slow and breathy, a sleepy hum that trails off.
  sloth: { wave: 'triangle', base: 369, beat: 0.58, cutoff: 900, vibrato: 0.015, vibratoRate: 3.5, volume: 0.16, spread: 0.05, attack: 0.09, tail: 0.3, breath: 0.5 },
  // Quick and bright, with a crisp start, filtered so it never pierces.
  fox: { wave: 'sawtooth', base: 720, beat: 0.22, cutoff: 1600, vibrato: 0.03, vibratoRate: 9, volume: 0.08, spread: 0.06, attack: 0.008, tail: 0.04, breath: 0 },
}

/** One sliding syllable: [pitch from, pitch to, start, length], pitches relative to the timbre's base and times in beats. */
type Syllable = [number, number, number, number]

/** A chirp's shape, and its loudness as a fraction of the animal's volume. */
interface ChirpShape {
  volume: number
  syllables: Syllable[]
}

export const CHIRPS: Record<Chirp, ChirpShape> = {
  // "Oh no!": a short high syllable falling into a long low one.
  dismayed: { volume: 1, syllables: [[1.3, 1.25, 0, 0.35], [1.05, 0.7, 0.45, 0.9]] },
  // "Ooh!": one rising syllable with a little lift at the end.
  pleased: { volume: 1, syllables: [[0.85, 1.45, 0, 0.6], [1.4, 1.6, 0.65, 0.3]] },
  // "Hmm": low, level and bending down, softest of all, as it comes while the child watches the board.
  thinking: { volume: 0.45, syllables: [[1, 1.05, 0, 0.4], [1.05, 0.92, 0.4, 0.8]] },
  // "Well played!": up, a step down, and up again.
  goodSport: { volume: 1, syllables: [[1, 1.3, 0, 0.35], [1.25, 1.2, 0.42, 0.3], [1.35, 1.65, 0.8, 0.55]] },
}

let noise: AudioBuffer | null = null

/** One second of white noise, made once, for breath. */
function noiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noise) return noise
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return noise
}

/** A gain that swells in over `attack`, holds, and fades from the syllable's last third until `tail` past its end. */
function envelope(ctx: AudioContext, peak: number, t0: number, t1: number, attack: number, tail: number): GainNode {
  const gain = ctx.createGain()
  const swell = Math.min(attack, (t1 - t0) / 3)
  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.exponentialRampToValueAtTime(peak, t0 + swell)
  gain.gain.setValueAtTime(peak, Math.max(t0 + swell, t1 - (t1 - t0) / 3))
  gain.gain.exponentialRampToValueAtTime(0.0001, t1 + tail)
  return gain
}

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

/** Plays an animal's chirp: its generated file when there is one, else made from its voice; `timbre` forces the made one, for tuning. */
export function playChirp(chirper: Chirper, chirp: Chirp, timbre?: Timbre): void {
  const ctx = audio()
  if (!ctx) return
  const url = CHIRP_FILES[chirpFileKey(chirper, chirp)]
  if (!url || timbre) return makeChirp(ctx, chirper, chirp, timbre ?? TIMBRES[chirper])
  void chirpBuffer(ctx, url).then((buffer) => {
    if (!buffer) return makeChirp(ctx, chirper, chirp, TIMBRES[chirper])
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = strayed(1, CHIRP_FILE_SPREAD, Math.random())
    const gain = ctx.createGain()
    gain.gain.value = CHIRP_FILE_VOLUME * CHIRPS[chirp].volume
    source.connect(gain).connect(ctx.destination)
    source.start()
  })
}

/** Makes an animal's chirp from its voice, at a pitch strayed a little. */
function makeChirp(ctx: AudioContext, chirper: Chirper, chirp: Chirp, timbre: Timbre): void {
  const pitch = strayed(timbre.base, timbre.spread, Math.random())
  const peak = timbre.volume * CHIRPS[chirp].volume
  const now = ctx.currentTime + 0.01
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = timbre.cutoff
  filter.connect(ctx.destination)
  for (const [from, to, start, length] of CHIRPS[chirp].syllables) {
    const t0 = now + start * timbre.beat
    const t1 = t0 + length * timbre.beat
    const end = t1 + timbre.tail + 0.02
    const osc = ctx.createOscillator()
    osc.type = timbre.wave
    osc.frequency.setValueAtTime(pitch * from, t0)
    osc.frequency.exponentialRampToValueAtTime(pitch * to, t1)
    const wobble = ctx.createOscillator()
    const depth = ctx.createGain()
    wobble.frequency.value = timbre.vibratoRate
    depth.gain.value = pitch * timbre.vibrato
    wobble.connect(depth).connect(osc.frequency)
    osc.connect(envelope(ctx, peak, t0, t1, timbre.attack, timbre.tail)).connect(filter)
    const nodes: AudioScheduledSourceNode[] = [osc, wobble]
    if (timbre.breath > 0) {
      // Noise around the voice's pitch, so the breath sits inside the hum.
      const breath = ctx.createBufferSource()
      breath.buffer = noiseBuffer(ctx)
      breath.loop = true
      const band = ctx.createBiquadFilter()
      band.type = 'bandpass'
      band.frequency.value = pitch * from
      band.Q.value = 1.5
      breath.connect(band).connect(envelope(ctx, peak * timbre.breath, t0, t1, timbre.attack, timbre.tail)).connect(filter)
      nodes.push(breath)
    }
    for (const node of nodes) {
      node.start(t0)
      node.stop(end)
    }
  }
}
