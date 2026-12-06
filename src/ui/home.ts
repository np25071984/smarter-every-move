import { loadProgress } from '../app/storage'
import { t } from '../i18n/text'
import { LESSONS } from '../lessons/catalog'
import { firstNotDone } from '../progress/progress'
import { h } from './dom'
import { soundSwitches } from './switches'
import type { Screen } from './layout'
import { createPip } from './panda'

export function homeScreen(): Screen {
  const progress = loadProgress()
  const started = progress.lessons.length > 0 && firstNotDone(LESSONS.map((l) => l.id), progress.lessons) !== null
  const pip = createPip()
  pip.say(started ? 'home.greeting.next' : 'home.greeting')
  const card = (href: string, icon: string, title: string, about: string) =>
    h('a', { class: 'card', href }, h('span', { class: 'icon', 'aria-hidden': 'true' }, icon), h('b', {}, title), h('span', {}, about))
  return {
    element: h(
      'div',
      { class: 'screen home' },
      h('div', { class: 'home-top' }, soundSwitches()),
      h('h1', { class: 'logo' }, t('app.title')),
      pip.element,
      h(
        'nav',
        { class: 'cards' },
        card('#/lessons', '📖', t('home.lessons'), t('home.lessons.about')),
        card('#/play', '🎲', t('home.practice'), t('home.practice.about')),
        card('#/puzzles', '🧩', t('home.puzzles'), t('home.puzzles.about')),
      ),
    ),
  }
}
