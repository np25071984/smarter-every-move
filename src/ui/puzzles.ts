// The puzzles screen, with the puzzle of the day, and a puzzle being solved (docs/VISION.md §4.4).

import { updateProgress } from '../app/storage'
import { isLineKey, t, type LineKey } from '../i18n/text'
import { morePuzzle, puzzleOfTheDay, solvePuzzle } from '../progress/progress'
import { childMoves, judgeMove, puzzleById, PUZZLES, solutionLine, type Puzzle } from '../puzzles/puzzles'
import { applyMove, type Move } from '../rules/moves'
import { BoardView } from './board'
import { h, wait } from './dom'
import { button, link, page, praise, type Screen } from './layout'
import { createPip } from './panda'
import { playSound } from './sounds'

/** How long a wrong move stays on the board before it is set back. */
const WRONG_MS = 1200
/** The pause before Pip's forced reply. */
const REPLY_MS = 500

/** The line naming a puzzle's goal and how many moves it takes. */
export function puzzleGoalLine(puzzle: Puzzle): LineKey {
  const key = `puzzle.goal.${puzzle.goal}.${childMoves(puzzle)}`
  if (!isLineKey(key)) throw new Error(`No line for ${key}`)
  return key
}

/** The local date, `YYYY-MM-DD`, that picks the puzzle of the day. */
function today(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const PUZZLE_IDS = PUZZLES.map((p) => p.id)
const puzzleTitle = (id: string): string => t('puzzle.title', { n: PUZZLE_IDS.indexOf(id) + 1 })

export function puzzleHomeScreen(): Screen {
  const progress = updateProgress((p) => puzzleOfTheDay(p, PUZZLE_IDS, today()))
  const daily = progress.daily!.id
  const solvedToday = progress.daily!.solved
  const more = morePuzzle(progress, PUZZLE_IDS, daily)
  const solvedCount = progress.puzzles.filter((id) => puzzleById(id)).length
  return {
    element: page(
      t('puzzles.title'),
      '#/',
      `${t('puzzles.solved')}: ${solvedCount}`,
      h(
        'main',
        { class: 'puzzle-home' },
        h(
          'a',
          { class: `card${solvedToday ? ' done' : ' next'}`, href: `#/puzzle/${daily}` },
          h('span', { class: 'icon', 'aria-hidden': 'true' }, solvedToday ? '⭐' : '🧩'),
          h('b', {}, t('puzzles.today')),
          h('span', {}, solvedToday ? t('puzzles.today.done') : puzzleTitle(daily)),
        ),
        link('puzzles.more', `#/puzzle/${more}`, solvedToday ? 'primary' : ''),
      ),
    ),
  }
}

export function puzzleScreen(id: string): Screen {
  const puzzle = puzzleById(id)
  if (!puzzle) return puzzleHomeScreen()
  return new PuzzleSolver(puzzle).screen
}

class PuzzleSolver {
  readonly screen: Screen
  /** The child's moves made so far along the solution. */
  private step = 0
  private alive = true
  private readonly line: ReturnType<typeof solutionLine>
  private readonly pip = createPip()
  private readonly board = new BoardView({ onMove: (m) => void this.moved(m), onOops: (o) => {
      playSound('wrong')
      this.pip.say(o, 'hmm', this.buttons())
    }, })

  constructor(private readonly puzzle: Puzzle) {
    this.line = solutionLine(puzzle)
    this.screen = {
      element: page(puzzleTitle(puzzle.id), '#/puzzles', null, h('main', { class: 'play' }, h('div', { class: 'board-wrap' }, this.board.element), this.pip.element)),
      dispose: () => (this.alive = false),
    }
    this.restart()
  }

  /** The goal, and for a `material` goal the tip that a piece may have to be given. */
  private get goalLines(): LineKey[] {
    const goal = puzzleGoalLine(this.puzzle)
    return this.puzzle.goal === 'material' ? [goal, 'puzzle.goal.hint'] : [goal]
  }

  private buttons(): HTMLElement[] {
    return [button('puzzle.retry', () => this.restart(), 'quiet')]
  }

  private restart(): void {
    this.step = 0
    this.board.show(this.line.positions[0]!, { interactive: true })
    this.pip.say(this.goalLines, 'happy', this.buttons())
  }

  private async moved(move: Move): Promise<void> {
    const before = this.line.positions[this.step * 2]!
    const verdict = judgeMove(this.puzzle, this.step, move)
    this.board.setInteractive(false)
    await this.board.animate(move)
    if (!this.alive) return
    const after = applyMove(before, move)
    this.board.show(after, { lastMove: move })
    if (verdict.kind === 'wrong') {
      playSound('wrong')
      this.pip.say('puzzle.wrong', 'hmm', [])
      await wait(WRONG_MS)
      if (!this.alive) return
      this.board.show(before, { interactive: true })
      this.pip.say(this.goalLines, 'happy', this.buttons())
      return
    }
    if (verdict.kind === 'solved') {
      const progress = updateProgress((p) => solvePuzzle(p, this.puzzle.id))
      const next = morePuzzle(progress, PUZZLE_IDS, this.puzzle.id)
      playSound('win')
      this.pip.say([praise(), 'puzzle.solved'], 'cheer', [link('puzzle.next', `#/puzzle/${next}`, 'primary')])
      return
    }
    playSound('right')
    this.pip.say('puzzle.good', 'happy', [])
    await wait(REPLY_MS)
    if (!this.alive) return
    await this.board.animate(verdict.reply)
    if (!this.alive) return
    this.step++
    this.board.show(this.line.positions[this.step * 2]!, { interactive: true, lastMove: verdict.reply })
    this.pip.say(this.goalLines, 'happy', this.buttons())
  }
}