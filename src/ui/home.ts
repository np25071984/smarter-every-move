import { loadProgress } from '../app/storage'
import { t } from '../i18n/text'
import { LESSONS } from '../lessons/catalog'
import { h } from './dom'
import { soundSwitches } from './switches'
import type { Screen } from './layout'
import { createPip } from './panda'
import { todaysPuzzle } from './puzzles'

/** Pip greets aloud on the first visit after the page loads; a child coming back sees the greeting without hearing it again. */
let greeted = false

export function homeScreen(): Screen {
  const progress = loadProgress()
  const lessonsDone = LESSONS.filter((l) => progress.lessons.includes(l.id)).length
  const started = lessonsDone > 0 && lessonsDone < LESSONS.length
  const pip = createPip()
  const greeting = started ? 'home.greeting.next' : 'home.greeting'
  if (greeted) pip.show(greeting)
  else pip.say(greeting)
  greeted = true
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
        card(
          '#/lessons',
          lessonsDone === LESSONS.length ? '⭐' : '📖',
          t('home.lessons'),
          t('home.lessons.about'),
          h('span', { class: 'wins' }, lessonsDone === LESSONS.length ? t('home.lessons.allDone') : t('home.lessons.progress', { n: lessonsDone, total: LESSONS.length })),
        ),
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
