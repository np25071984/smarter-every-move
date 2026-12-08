// Pip the panda and the speech bubble beside it, docked at the bottom of every screen for the whole visit (docs/SPEC.md §6).
// Pip is drawn again in scripts/preview.svg, public/icon.svg and docs/img/readme-icon-*.svg (docs/DEVELOPMENT.md, "Link preview and icons").

import { line, t, type LineKey } from '../i18n/text'
import { h, svg } from './dom'
import { screenClock } from './screens'
import { dropWaiting, speak } from './voice'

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
    // A paw that waves when Pip arrives on a new screen.
    svg('ellipse', { cx: 86, cy: 84, rx: 9, ry: 11, class: 'fur-dark paw' }),
  )
}

export interface Pip {
  /** Shows and speaks one or more lines, with buttons under them. */
  say(lines: LineKey | readonly LineKey[], mood?: Mood, buttons?: HTMLElement[]): void
  /** Shows lines without speaking them, and drops lines waiting to be said; tapping Pip still says them. */
  show(lines: LineKey | readonly LineKey[], mood?: Mood, buttons?: HTMLElement[]): void
  /** Changes Pip's mood and plays its movement, leaving the lines, the voice and the buttons as they are. */
  react(mood: Mood): void
}

function buildPip() {
  // Tapping Pip says the lines again, for a child who can't read them.
  const face = h('button', { class: 'panda', type: 'button', title: t('pip.again'), 'aria-label': t('pip.again') }, pandaSvg())
  const words = h('p', { class: 'words', 'aria-live': 'polite' })
  const actions = h('div', { class: 'actions' })
  const element = h('div', { class: 'pip quiet' }, face, h('div', { class: 'bubble' }, words, actions))
  let current: readonly LineKey[] = []
  // `spoken` marks that Pip has finished the lines, or had nothing to say aloud, so buttons waiting on Pip may glow.
  // Lines may wait for the ones playing, so `spoken` waits for their own start and end.
  const talk = (now = false) => {
    element.classList.remove('spoken')
    let started = false
    const speaking = speak(
      current,
      (on) => {
        face.classList.toggle('talking', on)
        if (on) {
          started = true
          element.classList.remove('spoken')
        } else if (started) element.classList.add('spoken')
      },
      now,
    )
    if (!speaking) element.classList.add('spoken')
  }
  face.addEventListener('click', () => talk(true))
  // The arrival ends with the wave, so the mood animations play again after it.
  element.addEventListener('animationend', (e) => {
    if (e.animationName === 'wave') element.classList.remove('arrive')
  })
  const restart = (el: Element, cls: string) => {
    el.classList.remove(cls)
    // Restart the animation even when it repeats.
    void (el as HTMLElement).offsetWidth
    el.classList.add(cls)
  }
  const show = (keys: LineKey | readonly LineKey[], mood: Mood, buttons: HTMLElement[]) => {
    current = typeof keys === 'string' ? [keys] : keys
    words.textContent = current.map(line).join(' ')
    actions.replaceChildren(...buttons)
    element.classList.toggle('quiet', current.length === 0)
    face.className = `panda ${mood}`
    restart(face, 'moved')
  }
  /** The mood alone: `talking` stays, so a line being spoken keeps moving Pip's mouth. */
  const react = (mood: Mood) => {
    face.classList.remove('happy', 'cheer', 'hmm')
    face.classList.add(mood)
    restart(face, 'moved')
  }
  return {
    element,
    show,
    talk,
    react,
    /** A new screen: the bubble empties and Pip waves. */
    arrive() {
      show([], 'happy', [])
      element.classList.remove('spoken')
      face.classList.remove('moved')
      restart(element, 'arrive')
    },
  }
}

let docked: ReturnType<typeof buildPip> | null = null
/** So a screen's late timer can't speak over the next one. */
const screens = screenClock()

const dock = () => (docked ??= buildPip())

/** Puts Pip's dock on the page once; its place and the room pages leave for it are set in the styles. */
export function mountPip(parent: HTMLElement): void {
  parent.append(h('aside', { class: 'dock' }, dock().element))
}

/** Called by the router before each screen is built. */
export function pipArrives(): void {
  screens.arrive()
  dock().arrive()
}

/** Pip for the screen being built; once the child has moved on, it says nothing. */
export function pagePip(): Pip {
  const live = screens.current()
  return {
    say(keys, mood = 'happy', buttons = []) {
      if (!live()) return
      dock().show(keys, mood, buttons)
      dock().talk()
    },
    show(keys, mood = 'happy', buttons = []) {
      if (!live()) return
      // Lines waiting from an earlier `say` would be heard under a bubble that no longer shows them.
      dropWaiting()
      dock().show(keys, mood, buttons)
      dock().element.classList.add('spoken')
    },
    react(mood) {
      if (live()) dock().react(mood)
    },
  }
}
