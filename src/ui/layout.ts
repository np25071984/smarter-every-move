import { t, type LineKey, type TextKey } from '../i18n/text'
import { h } from './dom'
import { topSwitches } from './switches'

export interface Screen {
  element: HTMLElement
  /** Stops timers and anything else still running when the child leaves the screen. */
  dispose?: () => void
}

/** A screen with a top bar: a back link, a title and an optional note on the right. */
export function page(title: string | Node, back: string | null, note: string | null, ...content: HTMLElement[]): HTMLElement {
  return h(
    'div',
    { class: 'screen' },
    h('header', { class: 'top' }, back ? h('a', { class: 'back', href: back }, '‹ ', t('nav.back')) : h('span'), h('h1', {}, title), h('div', { class: 'top-right' }, h('span', { class: 'note' }, note ?? ''), topSwitches())),
    ...content,
  )
}

export const button = (key: TextKey, onClick: () => void, cls = ''): HTMLButtonElement => h('button', { class: `btn ${cls}`, type: 'button', onclick: onClick }, t(key))

export const link = (key: TextKey, href: string, cls = ''): HTMLAnchorElement => h('a', { class: `btn ${cls}`, href }, t(key))

const PRAISE: LineKey[] = ['praise.1', 'praise.2', 'praise.3', 'praise.4']
export const praise = (): LineKey => PRAISE[Math.floor(Math.random() * PRAISE.length)]!
