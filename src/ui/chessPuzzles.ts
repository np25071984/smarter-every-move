// The chess puzzle of the day and a chess puzzle being solved (docs/SPEC.md §9).

import { loadProgress, updateProgress } from '../app/storage'
import { CHESS_LESSONS } from '../chess/lessonCatalog'
import { showsCoordinates } from '../chess/lessons'
import { chessChildMoves, chessPuzzleById, chessSolutionLine, CHESS_PUZZLES, judgeChessMove, type ChessPuzzle } from '../chess/puzzles'
import { applyMove, type Move } from '../chess/moves'
import { isLineKey, t, type LineKey } from '../i18n/text'
import { changeGame, dailyCardTarget, morePuzzle, puzzleOfTheDay, solvePuzzle } from '../progress/progress'
import { ChessBoardView } from './chessBoard'
import { promotionChoices } from './chessPromotion'
import { h, wait } from './dom'
import { button, link, page, praise, type Screen } from './layout'
import { createPip } from './panda'
import { today } from './puzzles'
import { playSound } from './sounds'

/** How long a wrong move stays on the board before it is set back. */
const WRONG_MS = 1200
/** The pause before Pip's forced reply. */
const REPLY_MS = 500

const IDS = CHESS_PUZZLES.map((p) => p.id)
const title = (id: string): string => t('puzzle.title', { n: IDS.indexOf(id) + 1 })

/** The line naming a puzzle's goal and how many moves it takes. */
export function chessPuzzleGoalLine(puzzle: ChessPuzzle): LineKey {
  const key = `chess.puzzle.goal.${puzzle.goal}.${chessChildMoves(puzzle)}`
  if (!isLineKey(key)) throw new Error(`No line for ${key}`)
  return key
}

/** The chess home's puzzle card: where it leads, whether today's puzzle is solved, and how many are. */
export function todaysChessPuzzle(): { href: string; solvedToday: boolean; solved: number } {
  const progress = updateProgress((p) => changeGame(p, 'chess', (g) => puzzleOfTheDay(g, IDS, today()))).chess
  return { href: `#/chess/puzzle/${dailyCardTarget(progress, IDS)}`, solvedToday: progress.daily!.solved, solved: progress.puzzles.filter((p) => chessPuzzleById(p)).length }
}

/** The puzzle `id`, or null for an id not in the catalog. */
export function chessPuzzleScreen(id: string): Screen | null {
  const puzzle = chessPuzzleById(id)
  return puzzle ? new ChessPuzzleSolver(puzzle).screen : null
}

class ChessPuzzleSolver {
  readonly screen: Screen
  /** The child's moves made so far along the solution. */
  private step = 0
  /** Counts restarts, so a move or reply still animating for an old try is dropped. */
  private version = 0
  private alive = true
  private readonly line: ReturnType<typeof chessSolutionLine>
  private readonly pip = createPip()
  private readonly board = new ChessBoardView({
    onMove: (moves) => this.chose(moves),
    coordinates: showsCoordinates(CHESS_LESSONS, loadProgress().chess.lessons),
    onOops: (o) => {
      playSound('wrong')
      this.pip.say(o, 'hmm', this.buttons())
    },
  })

  constructor(private readonly puzzle: ChessPuzzle) {
    this.line = chessSolutionLine(puzzle)
    this.screen = {
      element: page(title(puzzle.id), '#/chess', null, h('main', { class: 'play' }, h('div', { class: 'board-wrap' }, this.board.element), this.pip.element)),
      dispose: () => (this.alive = false),
    }
    this.restart()
  }

  private buttons(): HTMLElement[] {
    return [button('puzzle.retry', () => this.restart(), 'quiet')]
  }

  private restart(): void {
    this.version++
    this.step = 0
    this.board.show(this.line.positions[0]!, { interactive: true })
    this.pip.say(chessPuzzleGoalLine(this.puzzle), 'happy', this.buttons())
  }

  /** A pawn reaching the last rank asks what it becomes, as in a game. */
  private chose(moves: Move[]): void {
    if (moves.length === 1) return void this.moved(moves[0]!)
    this.board.setInteractive(false)
    let picked = false
    const pick = (move: Move) => {
      if (picked) return
      picked = true
      void this.moved(move)
    }
    this.pip.say('chess.promote', 'happy', [...promotionChoices(moves, pick), ...this.buttons()])
  }

  /** Whether the try that started at `version` is still the one on screen. */
  private current(version: number): boolean {
    return this.alive && version === this.version
  }

  private async moved(move: Move): Promise<void> {
    const version = this.version
    const before = this.line.positions[this.step * 2]!
    const verdict = judgeChessMove(this.puzzle, this.step, move)
    this.board.setInteractive(false)
    await this.board.animate(move)
    if (!this.current(version)) return
    this.board.show(applyMove(before, move), { lastMove: move })
    if (verdict.kind === 'wrong') {
      playSound('wrong')
      this.pip.say('puzzle.wrong', 'hmm', [])
      await wait(WRONG_MS)
      if (!this.current(version)) return
      this.board.show(before, { interactive: true })
      this.pip.say(chessPuzzleGoalLine(this.puzzle), 'happy', this.buttons())
      return
    }
    if (verdict.kind === 'solved') {
      const progress = updateProgress((p) => changeGame(p, 'chess', (g) => solvePuzzle(g, this.puzzle.id)))
      const next = morePuzzle(progress.chess, IDS, this.puzzle.id)
      playSound('win')
      this.pip.say([praise(), 'puzzle.solved'], 'cheer', [link('puzzle.next', `#/chess/puzzle/${next}`, 'primary')])
      return
    }
    playSound('right')
    this.pip.say('puzzle.good', 'happy', [])
    await wait(REPLY_MS)
    if (!this.current(version)) return
    await this.board.animate(verdict.reply)
    if (!this.current(version)) return
    this.step++
    this.board.show(this.line.positions[this.step * 2]!, { interactive: true, lastMove: verdict.reply })
    this.pip.say(chessPuzzleGoalLine(this.puzzle), 'happy', this.buttons())
  }
}

