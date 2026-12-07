// Pip's voice: the generated file of a line when there is one, else the device's own speech (docs/IMPLEMENTATION.md §7).

import { line, type LineKey } from '../i18n/text'
import { currentSettings, onSettingsChange } from './sounds'
import { lineLimitMs, speechStep } from './speechQueue'
import { deviceSpeechBroken } from './speechSupport'

/** The generated lines, by key: every `src/voice/en/<key>.m4a`. */
const VOICE_FILES: Record<string, string> = Object.fromEntries(
  Object.entries(import.meta.glob('../voice/en/*.m4a', { eager: true, query: '?url', import: 'default' }) as Record<string, string>).map(([path, url]) => [
    path.slice(path.lastIndexOf('/') + 1, -'.m4a'.length),
    url,
  ]),
)

/** Raised by every new line and by `stopSpeaking`, so a line still playing for an older call stops there. */
let turn = 0
let audio: HTMLAudioElement | null = null

/**
 * A voice for the device's speech, only from those that run on the device: the others send the text to a server.
 * Prefers the better-sounding voices some systems offer.
 */
function deviceVoice(): SpeechSynthesisVoice | null {
  if (!('speechSynthesis' in window) || deviceSpeechBroken(navigator.userAgent)) return null
  const local = speechSynthesis.getVoices().filter((v) => v.localService && v.lang.toLowerCase().startsWith('en'))
  const rank = (v: SpeechSynthesisVoice) => (/enhanced|premium|natural/i.test(v.name) ? 2 : 0) + (v.lang === 'en-US' ? 1 : 0)
  return local.sort((a, b) => rank(b) - rank(a))[0] ?? null
}

// Asking once starts loading the list in browsers that fill it later.
if ('speechSynthesis' in window) speechSynthesis.getVoices()

/** The `talking` of the line playing, so stopping it can say Pip has stopped; null when Pip is quiet. */
let ending: ((on: boolean) => void) | null = null
/** The newest lines asked for while others played: they start when those end. */
let waiting: { keys: readonly LineKey[]; talking: (on: boolean) => void } | null = null

/** Stops Pip, from the voice switch or a new screen, and tells the line playing that Pip has stopped. */
export function stopSpeaking(): void {
  const talking = ending
  halt()
  talking?.(false)
}

/** Stops whatever plays or waits, telling no one: a new line takes over from here. */
function halt(): void {
  turn++
  ending = null
  waiting = null
  quiet()
}

/** Silences the sound playing, leaving the turn as it is. */
function quiet(): void {
  audio?.pause()
  audio = null
  // Cancelling an idle synthesizer makes macOS restart its audio, which clicks; cancel only what is playing or queued.
  if ('speechSynthesis' in window && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel()
}

onSettingsChange((s) => {
  if (!s.voice) stopSpeaking()
})

/** Drops the lines waiting to be said, for a bubble that moves on to lines Pip doesn't say. */
export function dropWaiting(): void {
  waiting = null
}

/**
 * Says the lines one after another. `talking` is told when Pip starts and stops, to move its mouth.
 * `speechStep` decides whether they cut in, wait or are dropped; `now` is a tap on Pip.
 * Returns whether Pip is still speaking, these lines or the ones playing.
 */
export function speak(keys: readonly LineKey[], talking: (on: boolean) => void = () => {}, now = false): boolean {
  const step = speechStep({ playing: ending !== null, lines: keys.length, voiceOn: currentSettings().voice, now })
  if (step === 'keep') {
    waiting = null
    return true
  }
  if (step === 'wait') {
    waiting = { keys, talking }
    return true
  }
  stopSpeaking()
  talking(false)
  if (step === 'stop') return false
  start(keys, talking)
  return true
}

function start(keys: readonly LineKey[], talking: (on: boolean) => void): void {
  const mine = ++turn
  ending = talking
  // A line cut off by a newer one still reports its end or failure; only the newest may stop the talking or start what waits.
  const stop = () => {
    if (mine !== turn) return
    talking(false)
    ending = null
    const next = waiting
    waiting = null
    if (next) start(next.keys, next.talking)
  }
  /** Says line `i`, from its file unless `file` is false. Its end, its failure and the watchdog settle it once, whichever comes first. */
  const say = (i: number, file = true): void => {
    if (mine !== turn) return
    const key = keys[i]
    if (!key) return stop()
    talking(true)
    let settled = false
    const settle = (then: () => void) => () => {
      if (settled || mine !== turn) return
      settled = true
      window.clearTimeout(watchdog)
      then()
    }
    const done = settle(() => say(i + 1))
    const failed = settle(stop)
    const watchdog = window.setTimeout(
      settle(() => {
        quiet()
        say(i + 1)
      }),
      lineLimitMs(line(key)),
    )
    const url = file ? VOICE_FILES[key] : undefined
    if (url) {
      audio = new Audio(url)
      audio.onended = done
      audio.onerror = settle(() => say(i, false))
      // Some browsers refuse to play before the child's first tap; Pip then stays quiet. A file that fails to load reports through `onerror`.
      audio.play().catch((e: unknown) => {
        if (e instanceof DOMException && e.name === 'NotAllowedError') failed()
      })
    } else sayOnDevice(key, done, failed)
  }
  say(0)
}

function sayOnDevice(key: LineKey, done: () => void, failed: () => void): void {
  const voice = deviceVoice()
  if (!voice) return failed()
  const utterance = new SpeechSynthesisUtterance(line(key))
  utterance.voice = voice
  utterance.lang = voice.lang
  // Pitch and rate stay at the voice's defaults: changed, the voice sounds strange.
  utterance.onend = done
  utterance.onerror = failed
  speechSynthesis.speak(utterance)
}
