// The home page, where the child picks a game, and each game's own home (docs/VISION.md §4.9).

import { loadProgress } from '../app/storage'
import { t, type LineKey } from '../i18n/text'
import { LESSONS } from '../lessons/catalog'
import { h, svg } from './dom'
import { page, type Screen } from './layout'
import { createPip, type Pip } from './panda'
import { todaysPuzzle } from './puzzles'
import { soundSwitches } from './switches'

/** Screens whose greeting Pip has said aloud since the page loaded; coming back shows it without saying it again. */
const greeted = new Set<string>()

export function greet(pip: Pip, line: LineKey, where: string): void {
  if (greeted.has(where)) pip.show(line)
  else pip.say(line)
  greeted.add(where)
}

export const card = (href: string, icon: Node | string, title: string, about: string, ...extra: HTMLElement[]): HTMLAnchorElement =>
  h('a', { class: 'card', href }, h('span', { class: 'icon', 'aria-hidden': 'true' }, icon), h('b', {}, title), h('span', {}, about), ...extra)

/** A checkers man, drawn like the board's, for the checkers card. */
const checkersIcon = (): SVGSVGElement =>
  svg('svg', { viewBox: '-1 -1 2 2', class: 'card-piece' }, svg('circle', { r: 0.9, class: 'rim' }), svg('circle', { r: 0.68, class: 'face' }))

export function homeScreen(): Screen {
  const pip = createPip()
  greet(pip, 'home.greeting', 'home')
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
        card('#/checkers', checkersIcon(), t('home.checkers'), t('home.checkers.about')),
        card('#/chess', h('span', { class: 'chess-icon' }, '♞︎'), t('home.chess'), t('home.chess.about')),
      ),
    ),
  }
}

export function checkersHomeScreen(): Screen {
  const progress = loadProgress()
  const lessonsDone = LESSONS.filter((l) => progress.lessons.includes(l.id)).length
  const started = lessonsDone > 0 && lessonsDone < LESSONS.length
  const pip = createPip()
  greet(pip, started ? 'home.greeting.next' : 'checkers.hello', 'checkers')
  const puzzle = todaysPuzzle()
  return {
    element: page(
      t('home.checkers'),
      '#/',
      null,
      h(
        'div',
        { class: 'home' },
        pip.element,
        h(
          'nav',
          { class: 'cards' },
          card(
            '#/checkers/lessons',
            lessonsDone === LESSONS.length ? '⭐' : '📖',
            t('home.lessons'),
            t('home.lessons.about'),
            h('span', { class: 'wins' }, lessonsDone === LESSONS.length ? t('home.lessons.allDone') : t('home.lessons.progress', { n: lessonsDone, total: LESSONS.length })),
          ),
          card('#/checkers/play', '🎲', t('home.practice'), t('home.practice.about')),
          card(
            puzzle.href,
            puzzle.solvedToday ? '⭐' : '🧩',
            t('home.puzzle'),
            t(puzzle.solvedToday ? 'home.puzzle.done' : 'home.puzzle.about'),
            h('span', { class: 'wins' }, t('home.puzzle.solved', { n: puzzle.solved })),
          ),
        ),
      ),
    ),
  }
}

export function chessHomeScreen(): Screen {
  const pip = createPip()
  greet(pip, 'chess.hello', 'chess')
  return {
    element: page(
      t('home.chess'),
      '#/',
      null,
      h('div', { class: 'home' }, pip.element, h('nav', { class: 'cards' }, card('#/chess/play', '🎲', t('home.practice'), t('home.practice.about')))),
    ),
  }
}
