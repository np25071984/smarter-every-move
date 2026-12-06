// Pip the panda and the speech bubble beside it (docs/VISION.md §4.6).

import { line, t, type LineKey } from '../i18n/text'
import { h, svg } from './dom'
import { speak } from './voice'

export type Mood = 'happy' | 'cheer' | 'hmm'

function pandaSvg(): SVGSVGElement {
  const ear = (cx: number) => svg('circle', { cx, cy: 22, r: 13, class: 'fur-dark' })
  const patch = (cx: number, rotate: number) => svg('ellipse', { cx, cy: 54, rx: 10, ry: 13, transform: `rotate(${rotate} ${cx} 54)`, class: 'fur-dark' })
  const eye = (cx: number) => svg('circle', { cx, cy: 52, r: 3.6, class: 'eye' })
  const cheek = (cx: number) => svg('ellipse', { cx, cy: 70, rx: 6, ry: 3.5, class: 'cheek' })
  return svg(
    'svg',
    { viewBox: '0 0 100 100', class: 'panda-face', 'aria-hidden': 'true' },
    ear(20),
    ear(80),
    svg('circle', { cx: 50, cy: 56, r: 38, class: 'fur-light' }),
    patch(34, 25),
    patch(66, -25),
    eye(35),
    eye(65),
    cheek(24),
    cheek(76),
    svg('ellipse', { cx: 50, cy: 66, rx: 6, ry: 4, class: 'fur-dark' }),
    svg('path', { d: 'M42 74 Q50 82 58 74', class: 'mouth' }),
  )
}

export interface Pip {
  element: HTMLElement
  /** Shows and speaks one or more lines, with buttons under them. */
  say(lines: LineKey | readonly LineKey[], mood?: Mood, buttons?: HTMLElement[]): void
  /** Shows lines without speaking them; tapping Pip still says them. */
  show(lines: LineKey | readonly LineKey[], mood?: Mood): void
}

export function createPip(): Pip {
  // Tapping Pip says the lines again, for a child who can't read them.
  const face = h('button', { class: 'panda', type: 'button', title: t('pip.again'), 'aria-label': t('pip.again') }, pandaSvg())
  const words = h('p', { class: 'words', 'aria-live': 'polite' })
  const actions = h('div', { class: 'actions' })
  const element = h('div', { class: 'pip' }, face, h('div', { class: 'bubble' }, words, actions))
  let current: readonly LineKey[] = []
  const talk = () => speak(current, (on) => face.classList.toggle('talking', on))
  face.addEventListener('click', talk)
  const show = (keys: LineKey | readonly LineKey[], mood: Mood, buttons: HTMLElement[]) => {
    current = typeof keys === 'string' ? [keys] : keys
    words.textContent = current.map(line).join(' ')
    actions.replaceChildren(...buttons)
    face.className = `panda ${mood}`
    // Restart the mood's animation even when the mood repeats.
    void face.offsetWidth
    face.classList.add('moved')
  }
  return {
    element,
    say(keys, mood = 'happy', buttons = []) {
      show(keys, mood, buttons)
      talk()
    },
    show(keys, mood = 'happy') {
      show(keys, mood, [])
    },
  }
}