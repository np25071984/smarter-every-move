// The home page, where the child picks a game, and each game's own home (docs/SPEC.md §9).

import { loadProgress } from '../app/storage'
import { t, type LineKey } from '../i18n/text'
import { CHESS_LESSONS } from '../chess/lessonCatalog'
import { LESSONS } from '../lessons/catalog'
import { gameProgress, nextStep, type GameId } from '../progress/progress'
import { h, svg } from './dom'
import { link, page, type Screen } from './layout'
import { pagePip, type Pip } from './panda'
import { todaysChessPuzzle } from './chessPuzzles'
import { todaysPuzzle } from './puzzles'
import { topSwitches } from './switches'

/** Screens whose greeting Pip has said aloud since the page loaded; coming back shows it without saying it again. */
const greeted = new Set<string>()

/** A different child is playing: each screen greets them aloud again. */
export const forgetGreetings = (): void => greeted.clear()

export function greet(pip: Pip, line: LineKey, where: string, buttons: HTMLElement[] = []): void {
  if (greeted.has(where)) pip.show(line, 'happy', buttons)
  else pip.say(line, 'happy', buttons)
  greeted.add(where)
}

/** Pip's button for what to do next in `game`, whose lessons are `ids`: the next lesson, today's puzzle, or a game (`nextStep`). */
export function nextStepButton(game: GameId, ids: readonly string[]): HTMLAnchorElement {
  const puzzle = game === 'chess' ? todaysChessPuzzle() : todaysPuzzle()
  const step = nextStep(gameProgress(loadProgress(), game), ids, puzzle.solvedToday)
  if (step.kind === 'lesson') return link(step.first ? 'next.firstLesson' : 'lesson.nextLesson', `#/${game}/lesson/${step.id}`, 'primary')
  if (step.kind === 'puzzle') return link('home.puzzle', puzzle.href, 'primary')
  return link('next.play', `#/${game}/play`, 'primary')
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

/** What makes the site safe for kids, as the parents' section lists it. */
const SAFETY = ['home.parents.data', 'home.parents.online', 'home.parents.chatbot', 'home.parents.hooks', 'home.parents.gentle', 'home.parents.friendly', 'home.parents.patient'] as const

export function homeScreen(): Screen {
  const pip = pagePip()
  greet(pip, 'home.greeting', 'home')
  return {
    element: h(
      'div',
      { class: 'screen home' },
      h('div', { class: 'home-top' }, topSwitches()),
      h('h1', { class: 'logo' }, t('app.title')),
      h('p', { class: 'subtitle' }, t('app.subtitle')),
      h(
        'nav',
        { class: 'cards' },
        card('#/checkers', checkersIcon(), t('home.checkers'), t('home.checkers.about')),
        card('#/chess', h('span', { class: 'chess-icon' }, '♞︎'), t('home.chess'), t('home.chess.about')),
      ),
      h(
        'section',
        { class: 'parents' },
        h('h2', {}, t('home.parents.title')),
        h('p', {}, t('home.parents.about')),
        h('p', {}, t('home.parents.firstSteps')),
        h('p', {}, t('home.parents.together')),
        h('p', {}, t('home.parents.players')),
        h('p', { class: 'safe' }, t('home.parents.safe')),
        h('ul', {}, ...SAFETY.map((key) => h('li', {}, t(key)))),
      ),
    ),
  }
}

export function checkersHomeScreen(): Screen {
  const progress = loadProgress()
  const lessonsDone = LESSONS.filter((l) => progress.lessons.includes(l.id)).length
  const started = lessonsDone > 0 && lessonsDone < LESSONS.length
  const pip = pagePip()
  greet(pip, started ? 'home.greeting.next' : 'checkers.hello', 'checkers', [nextStepButton('checkers', LESSONS.map((l) => l.id))])
  return {
    element: page(
      t('home.checkers'),
      '#/',
      null,
      h(
        'div',
        { class: 'home' },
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
  const pip = pagePip()
  greet(pip, 'chess.hello', 'chess', [nextStepButton('chess', CHESS_LESSONS.map((l) => l.id))])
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
  return { element: page(t('home.chess'), '#/', null, h('div', { class: 'home' }, lessons)) }
}
