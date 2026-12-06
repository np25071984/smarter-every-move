// The two sound switches in the top bar: the board's sounds and Pip's voice.

import { t, type TextKey } from '../i18n/text'
import type { Settings } from '../progress/settings'
import { h } from './dom'
import { changeSettings, currentSettings } from './sounds'

export function soundSwitches(): HTMLElement {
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
  return h('div', { class: 'switches' }, toggle('sounds', 'settings.sounds', '🔊', '🔇'), toggle('voice', 'settings.voice', '🗣️', '🤐'))
}
