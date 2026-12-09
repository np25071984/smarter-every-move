// Every sound on one page, to listen to while tuning: served by `npm run dev` at /sounds.html, never built (docs/DEVELOPMENT.md).

import { lines, type LineKey } from '../i18n/en'
import { h } from '../ui/dom'
import { CHIRPS, currentSettings, playChirp, playSound, soundNames, TIMBRES, type Chirp, type Chirper } from '../ui/sounds'
import { speak } from '../ui/voice'

const recorded = new Set(Object.keys(import.meta.glob('../voice/en/*.m4a')).map((path) => path.slice(path.lastIndexOf('/') + 1, -'.m4a'.length)))

/** Gap between repeats, short enough that a chirp's tail meets the next one, as in a run of captures. */
const REPEAT_MS = 700

const button = (label: string, onClick: () => void) => h('button', { onclick: onClick }, label)

function repeat(play: () => void, times: number): void {
  for (let i = 0; i < times; i++) setTimeout(play, i * REPEAT_MS)
}

const chirpers = Object.keys(TIMBRES) as Chirper[]
const chirps = Object.keys(CHIRPS) as Chirp[]
const lineKeys = Object.keys(lines) as LineKey[]

const switches = currentSettings()
const note = h('p', {}, `Sounds are ${switches.sounds ? 'on' : 'off'} and Pip's voice is ${switches.voice ? 'on' : 'off'}: the site's switches apply here.`)

document.body.append(
  h('style', {}, `
    body { font: 16px system-ui, sans-serif; margin: 2rem auto; max-width: 60rem; padding: 0 1rem; }
    button { margin: 0.15rem; padding: 0.35rem 0.7rem; font: inherit; cursor: pointer; }
    table { border-collapse: collapse; }
    td, th { padding: 0.25rem 0.6rem; text-align: left; vertical-align: top; border-bottom: 1px solid #ddd; }
    .missing { color: #999; }
    code { font-size: 0.85em; }
  `),
  h('h1', {}, 'Every sound'),
  note,
  h('h2', {}, 'Board'),
  h('p', {}, ...soundNames().map((sound) => button(sound, () => playSound(sound)))),
  h('h2', {}, 'Chirps'),
  h(
    'table',
    {},
    h('tr', {}, h('th', {}), ...chirps.map((chirp) => h('th', {}, chirp)), h('th', {})),
    ...chirpers.map((chirper) =>
      h(
        'tr',
        {},
        h('th', {}, chirper),
        ...chirps.map((chirp) =>
          h(
            'td',
            {},
            button('play', () => playChirp(chirper, chirp)),
            button('×3', () => repeat(() => playChirp(chirper, chirp), 3)),
            button('made', () => playChirp(chirper, chirp, TIMBRES[chirper])),
          ),
        ),
        h('td', {}, button('all four', () => chirps.forEach((chirp, i) => setTimeout(() => playChirp(chirper, chirp), i * 1500)))),
      ),
    ),
  ),
  h('p', {}, '×3 plays a chirp three times, ', String(REPEAT_MS), ' ms apart, to hear tails and overlaps. Play uses the generated file when there is one; made plays the chirp made from the animal\'s voice.'),
  h('h2', {}, `Pip's lines: ${recorded.size} of ${lineKeys.length} recorded`),
  h('p', {}, 'Grey lines have no recording yet and play in the device voice.'),
  h(
    'table',
    {},
    ...lineKeys.map((key) =>
      h('tr', { class: recorded.has(key) ? undefined : 'missing' }, h('td', {}, button('▶', () => speak([key], undefined, true))), h('td', {}, h('code', {}, key)), h('td', {}, lines[key])),
    ),
  ),
)
