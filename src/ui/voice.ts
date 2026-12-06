// Pip's voice: the generated file of a line when there is one, else the device's own speech (docs/IMPLEMENTATION.md §7).

import { line, type LineKey } from '../i18n/text'
import { currentSettings, onSettingsChange } from './sounds'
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

/** The `talking` of the line playing, so stopping it can say Pip has stopped. */
let ending: ((on: boolean) => void) | null = null

/** Stops Pip, from the voice switch or a new screen, and tells the line playing that Pip has stopped. */
export function stopSpeaking(): void {
  const talking = ending
  halt()
  talking?.(false)
}

/** Stops whatever plays, telling no one: a new line takes over from here. */
function halt(): void {
  turn++
  ending = null
  audio?.pause()
  audio = null
  // Cancelling an idle synthesizer makes macOS restart its audio, which clicks; cancel only what is playing or queued.
  if ('speechSynthesis' in window && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel()
}

onSettingsChange((s) => {
  if (!s.voice) stopSpeaking()
})

/** Says the lines one after another. `talking` is told when Pip starts and stops, to move its mouth. */
export function speak(keys: readonly LineKey[], talking: (on: boolean) => void = () => {}): void {
  halt()
  talking(false)
  if (!currentSettings().voice) return
  const mine = ++turn
  ending = talking
  // A line cut off by a newer one still reports its end or failure; only the newest may stop the talking.
  const stop = () => {
    if (mine === turn) talking(false)
  }
  const next = (i: number): void => {
    if (mine !== turn) return
    const key = keys[i]
    if (!key) return stop()
    talking(true)
    const done = () => next(i + 1)
    const url = VOICE_FILES[key]
    if (url) {
      audio = new Audio(url)
      audio.onended = done
      audio.onerror = () => sayOnDevice(key, done, stop)
      // Some browsers refuse to play before the child's first tap; Pip then stays quiet.
      audio.play().catch(stop)
    } else sayOnDevice(key, done, stop)
  }
  next(0)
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
