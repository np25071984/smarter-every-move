// The top bar's buttons: who is playing, and the two sound switches for the board's sounds and Pip's voice.

import { currentProfile } from '../app/storage'
import { t, type TextKey } from '../i18n/text'
import type { Settings } from '../progress/settings'
import { h } from './dom'
import { changeSettings, currentSettings } from './sounds'

/** The playing child's animal, which leads to the question of who is playing. */
export const playerButton = (): HTMLAnchorElement =>
  h('a', { class: 'switch player', href: '#/who', title: t('profiles.switch'), 'aria-label': t('profiles.switch') }, currentProfile()?.animal ?? '👤')

export function topSwitches(): HTMLElement {
  const toggle = (setting: keyof Settings, label: TextKey, on: string, off: string) => {
    const b = h('button', { class: 'switch', type: 'button', title: t(label), 'aria-label': t(label) })
    const draw = () => {
      const value = currentSettings()[setting]
      b.textContent = value ? on : off
      b.setAttribute('aria-pressed', String(value))
    }
    b.addEventListener('click', () => {
      changeSettings({ [setting]: !currentSettings()[setting] })
      draw()
    })
    draw()
    return b
  }
  return h('div', { class: 'switches' }, playerButton(), toggle('sounds', 'settings.sounds', '🔊', '🔇'), toggle('voice', 'settings.voice', '🗣️', '🤐'))
}
