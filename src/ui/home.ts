// The home page, where the child picks a game, and each game's own home (docs/SPEC.md §9).

import { loadProgress } from '../app/storage'
import { t, type LineKey } from '../i18n/text'
import { CHESS_LESSONS } from '../chess/lessonCatalog'
import { LESSONS } from '../lessons/catalog'
import { gameProgress, type GameId } from '../progress/progress'
import { h, svg } from './dom'
import { page, type Screen } from './layout'
import { createPip, type Pip } from './panda'
import { todaysChessPuzzle } from './chessPuzzles'
import { todaysPuzzle } from './puzzles'
import { topSwitches } from './switches'

/** Screens whose greeting Pip has said aloud since the page loaded; coming back shows it without saying it again. */
const greeted = new Set<string>()

/** A different child is playing: each screen greets them aloud again. */
export const forgetGreetings = (): void => greeted.clear()

export function greet(pip: Pip, line: LineKey, where: string): void {
  if (greeted.has(where)) pip.show(line)
  else pip.say(line)
  greeted.add(where)
}

export const card = (href: string, icon: Node | string, title: string, about: string, ...extra: HTMLElement[]): HTMLAnchorElement =>
  h('a', { class: 'card', href }, h('span', { class: 'icon', 'aria-hidden': 'true' }, icon), h('b', {}, title), h('span', {}, about), ...extra)

/** The lessons card of a game: how many are done, and a star once all are. */
function lessonsCard(game: GameId, ids: readonly string[]): HTMLAnchorElement {
  const finished = gameProgress(loadProgress(), game).lessons
  const done = ids.filter((id) => finished.includes(id)).length
  const all = done === ids.length
  return card(
    `#/${game}/lessons`,
    all ? '⭐' : '📖',
    t('home.lessons'),
    t('home.lessons.about'),
    h('span', { class: 'wins' }, all ? t('home.lessons.allDone') : t('home.lessons.progress', { n: done, total: ids.length })),
  )
}

/** The puzzle of the day card of a game, which leads on to more puzzles once today's is solved. */
const puzzleCard = (puzzle: { href: string; solvedToday: boolean; solved: number }): HTMLAnchorElement =>
  card(
    puzzle.href,
    puzzle.solvedToday ? '⭐' : '🧩',
    t('home.puzzle'),
    t(puzzle.solvedToday ? 'home.puzzle.done' : 'home.puzzle.about'),
    h('span', { class: 'wins' }, t('home.puzzle.solved', { n: puzzle.solved })),
  )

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
      h('div', { class: 'home-top' }, topSwitches()),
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
          lessonsCard(
            'checkers',
            LESSONS.map((l) => l.id),
          ),
          card('#/checkers/play', '🎲', t('home.practice'), t('home.practice.about')),
          puzzleCard(todaysPuzzle()),
        ),
      ),
    ),
  }
}

export function chessHomeScreen(): Screen {
  const pip = createPip()
  greet(pip, 'chess.hello', 'chess')
  const lessons = h(
    'nav',
    { class: 'cards' },
    lessonsCard(
      'chess',
      CHESS_LESSONS.map((l) => l.id),
    ),
    card('#/chess/play', '🎲', t('home.practice'), t('home.practice.about')),
    puzzleCard(todaysChessPuzzle()),
  )
  return { element: page(t('home.chess'), '#/', null, h('div', { class: 'home' }, pip.element, lessons)) }
}
