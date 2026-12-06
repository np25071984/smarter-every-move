import { loadProgress } from '../app/storage'
import { t } from '../i18n/text'
import { LESSONS } from '../lessons/catalog'
import { firstNotDone } from '../progress/progress'
import { h } from './dom'
import { soundSwitches } from './switches'
import type { Screen } from './layout'
import { createPip } from './panda'
import { todaysPuzzle } from './puzzles'

export function homeScreen(): Screen {
  const progress = loadProgress()
  const started = progress.lessons.length > 0 && firstNotDone(LESSONS.map((l) => l.id), progress.lessons) !== null
  const pip = createPip()
  pip.say(started ? 'home.greeting.next' : 'home.greeting')
  const puzzle = todaysPuzzle()
  const card = (href: string, icon: string, title: string, about: string, ...extra: HTMLElement[]) =>
    h('a', { class: 'card', href }, h('span', { class: 'icon', 'aria-hidden': 'true' }, icon), h('b', {}, title), h('span', {}, about), ...extra)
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
        card(
          puzzle.href,
          puzzle.solvedToday ? '⭐' : '🧩',
          t('home.puzzle'),
          t(puzzle.solvedToday ? 'home.puzzle.done' : 'home.puzzle.about'),
          h('span', { class: 'wins' }, t('home.puzzle.solved', { n: puzzle.solved })),
        ),
      ),
    ),
  }
}
