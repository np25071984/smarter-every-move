// The puzzle list and a puzzle being solved (docs/VISION.md §4.4).

import { loadProgress, updateProgress } from '../app/storage'
import { isLineKey, t, type LineKey } from '../i18n/text'
import { firstNotDone, solvePuzzle } from '../progress/progress'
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

export function puzzleListScreen(): Screen {
  const solved = loadProgress().puzzles
  const next = firstNotDone(
    PUZZLES.map((p) => p.id),
    solved,
  )
  const tiles = PUZZLES.map((puzzle, i) =>
    h(
      'a',
      { class: `tile small${solved.includes(puzzle.id) ? ' done' : ''}${puzzle.id === next ? ' next' : ''}`, href: `#/puzzle/${puzzle.id}` },
      h('span', { class: 'num' }, String(i + 1)),
      solved.includes(puzzle.id) ? h('span', { class: 'tick' }, '✓') : null,
    ),
  )
  return { element: page(t('puzzles.title'), '#/', t('puzzles.solved') + `: ${solved.filter((id) => puzzleById(id)).length}/${PUZZLES.length}`, h('div', { class: 'tiles' }, ...tiles)) }
}

export function puzzleScreen(id: string): Screen {
  const puzzle = puzzleById(id)
  if (!puzzle) return puzzleListScreen()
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
    const number = PUZZLES.indexOf(puzzle) + 1
    this.screen = {
      element: page(t('puzzle.title', { n: number }), '#/puzzles', null, h('main', { class: 'play' }, h('div', { class: 'board-wrap' }, this.board.element), this.pip.element)),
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
      const next = firstNotDone(
        PUZZLES.map((p) => p.id),
        progress.puzzles,
      )
      const buttons = [next ? link('puzzle.next', `#/puzzle/${next}`, 'primary') : null, link('puzzle.toList', '#/puzzles')].filter((b) => b !== null)
      playSound('win')
      this.pip.say([praise(), 'puzzle.solved'], 'cheer', buttons)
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