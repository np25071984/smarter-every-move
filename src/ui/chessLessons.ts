// The chess lesson player (docs/SPEC.md §2); the list is the one both games share (`lessons.ts`).

import { loadProgress, updateProgress } from '../app/storage'
import { fromFen, parseSquare } from '../chess/board'
import { CHESS_LESSONS, chessLessonById } from '../chess/lessonCatalog'
import { chessBoardAt, chessGoalReached, showsCoordinates, type ChessLesson } from '../chess/lessons'
import { applyMove, type Move } from '../chess/moves'
import { t } from '../i18n/text'
import { changeGame, completeLesson, nextNotDone } from '../progress/progress'
import { ChessBoardView } from './chessBoard'
import { promotionChoices } from './chessPromotion'
import type { ChessOops } from './chessSelection'
import { h } from './dom'
import { button, link, page, praise, type Screen } from './layout'
import { afterStep } from '../lessons/lessons'
import { pagePip } from './panda'
import { playSound } from './sounds'

export function chessLessonScreen(id: string): Screen | null {
  const lesson = chessLessonById(id)
  return lesson ? new ChessLessonPlayer(lesson).screen : null
}

class ChessLessonPlayer {
  readonly screen: Screen
  private step = 0
  private busy = false
  /** Counts the times a step is set up, so a move still animating after "Again" is dropped. */
  private version = 0
  private readonly pip = pagePip()
  private readonly board: ChessBoardView
  private readonly note = h('span', { class: 'note' })

  constructor(private readonly lesson: ChessLesson) {
    this.board = new ChessBoardView({ onMove: (moves) => this.chose(moves), onOops: (o) => this.oops(o), onIdleTap: () => this.nudge(), coordinates: showsCoordinates(CHESS_LESSONS, loadProgress().chess.lessons, lesson) })
    const element = page(t(lesson.title), '#/chess/lessons', null, h('main', { class: 'play' }, h('div', { class: 'board-wrap' }, this.board.element)))
    element.querySelector('.top .note')!.replaceWith(this.note)
    this.screen = { element }
    this.showStep()
  }

  private get current() {
    return this.lesson.steps[this.step]!
  }

  private get before() {
    return fromFen(chessBoardAt(this.lesson, this.step))
  }

  private showStep(): void {
    const step = this.current
    this.busy = false
    this.note.textContent = t('lesson.step', { n: this.step + 1, total: this.lesson.steps.length })
    this.version++
    this.board.show(this.before, { interactive: !!step.task, highlight: step.highlight?.map(parseSquare), glow: step.glow?.map(parseSquare) })
    if (step.task) this.pip.say(step.text, 'happy', this.taskButtons())
    else this.pip.say(step.text, 'happy', [this.nextButton()])
  }

  /** While a task waits, a button sets the board back, in case the child is lost. */
  private taskButtons(): HTMLElement[] {
    return [button('lesson.again', () => this.showStep(), 'quiet')]
  }

  /** The Next button on show, if any; it glows once Pip has finished speaking. */
  private next: HTMLElement | null = null

  private nextButton(): HTMLElement {
    const b = button('lesson.next', () => (this.isLast ? this.finish() : this.advance()), 'primary after-pip')
    // Once the bounce ends, the glow comes back.
    b.addEventListener('animationend', (e) => {
      if (e.animationName === 'nudge') b.classList.remove('nudge')
    })
    queueMicrotask(() => b.focus())
    this.next = b
    return b
  }

  /** A tap on the board while it takes no moves: Pip tilts its head and Next bounces, to show where to go. */
  private nudge(): void {
    const next = this.next
    if (this.current.task || !next?.isConnected) return
    playSound('nudge')
    this.pip.react('hmm')
    next.classList.remove('nudge')
    void next.offsetWidth
    next.classList.add('nudge')
  }

  private oops(o: ChessOops): void {
    playSound('wrong')
    this.pip.say(o, 'hmm', this.taskButtons())
  }

  private advance(): void {
    this.step++
    this.showStep()
  }

  /** A pawn reaching the last rank asks what it becomes, as in a game; any other move is played. */
  private chose(moves: Move[]): void {
    if (moves.length === 1) return void this.moved(moves[0]!)
    this.board.setInteractive(false)
    this.pip.say('chess.promote', 'happy', [...promotionChoices(moves, (move) => void this.moved(move)), ...this.taskButtons()])
  }

  private async moved(move: Move): Promise<void> {
    const task = this.current.task
    if (!task || this.busy) return
    this.busy = true
    this.board.setInteractive(false)
    const version = this.version
    const after = applyMove(this.before, move)
    await this.board.animate(move)
    if (version !== this.version) return
    this.board.show(after, { lastMove: move })
    if (chessGoalReached(task.goal, move, after)) {
      this.solved()
    } else {
      playSound('wrong')
      this.pip.say(task.hint, 'hmm', [button('lesson.again', () => this.showStep(), 'primary')])
    }
  }

  private get isLast(): boolean {
    return afterStep(this.step, this.lesson.steps.length) === 'done'
  }

  /** A step answered: Pip cheers and offers Next, or, on the last step, the lesson is done at once. */
  private solved(): void {
    if (this.isLast) return this.finish()
    playSound('right')
    this.pip.say(praise(), 'cheer', [this.nextButton()])
  }

  private finish(): void {
    const progress = updateProgress((p) => changeGame(p, 'chess', (g) => completeLesson(g, this.lesson.id)))
    const next = nextNotDone(
      CHESS_LESSONS.map((l) => l.id),
      progress.chess.lessons,
      this.lesson.id,
    )
    const buttons = [next ? link('lesson.nextLesson', `#/chess/lesson/${next}`, 'primary') : link('home.practice', '#/chess/play', 'primary'), link('lesson.toList', '#/chess/lessons')]
    playSound('win')
    this.pip.say('lesson.complete', 'cheer', buttons)
  }
}
