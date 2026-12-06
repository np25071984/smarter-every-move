// The lesson list and the lesson player (docs/SPEC.md §2).

import { loadProgress, updateProgress } from '../app/storage'
import { t } from '../i18n/text'
import { LESSONS, lessonById } from '../lessons/catalog'
import { boardAt, goalReached, touchReached, type Lesson } from '../lessons/lessons'
import type { TextKey } from '../i18n/en'
import { completeLesson, firstNotDone, gameProgress, type GameId } from '../progress/progress'
import { fromDiagram, type Square } from '../rules/board'
import { applyMove, type Move } from '../rules/moves'
import { BoardView } from './board'
import { h } from './dom'
import { button, link, page, praise, type Screen } from './layout'
import { nextStepButton } from './home'
import { answerTap } from './lessonTap'
import { pagePip } from './panda'
import type { Oops } from './selection'
import { playSound } from './sounds'

/** What the lesson list needs of a lesson, in either game. */
interface ListedLesson {
  id: string
  title: TextKey
  about: TextKey
}

/** A game's lessons, one row each, marking those done and the next one. */
export function lessonListScreen(game: GameId, lessons: readonly ListedLesson[]): Screen {
  const done = gameProgress(loadProgress(), game).lessons
  const next = firstNotDone(
    lessons.map((l) => l.id),
    done,
  )
  const items = lessons.map((lesson, i) =>
    h(
      'a',
      { class: `row${done.includes(lesson.id) ? ' done' : ''}${lesson.id === next ? ' next' : ''}`, href: `#/${game}/lesson/${lesson.id}` },
      h('span', { class: 'num' }, String(i + 1)),
      h('span', { class: 'text' }, h('b', {}, t(lesson.title)), h('span', {}, t(lesson.about))),
      done.includes(lesson.id) ? h('span', { class: 'tick' }, '✓ ', t('lessons.done')) : null,
    ),
  )
  pagePip().say(next ? 'lessons.pick' : 'lessons.allDone', 'happy', [
    nextStepButton(
      game,
      lessons.map((l) => l.id),
    ),
  ])
  return { element: page(t('lessons.title'), `#/${game}`, null, h('div', { class: 'rows' }, ...items)) }
}

export function lessonScreen(id: string): Screen {
  const lesson = lessonById(id)
  if (!lesson) return lessonListScreen('checkers', LESSONS)
  return new LessonPlayer(lesson).screen
}

class LessonPlayer {
  readonly screen: Screen
  private step = 0
  private busy = false
  /** Counts the times a step is set up, so a move still animating after "Again" is dropped. */
  private version = 0
  private readonly pip = pagePip()
  private readonly board = new BoardView({ onMove: (m) => void this.moved(m), onOops: (o) => this.oops(o), onIdleTap: (sq) => this.tapped(sq) })
  private readonly note = h('span', { class: 'note' })

  constructor(private readonly lesson: Lesson) {
    const element = page(t(lesson.title), '#/checkers/lessons', null, h('main', { class: 'play' }, h('div', { class: 'board-wrap' }, this.board.element)))
    element.querySelector('.top .note')!.replaceWith(this.note)
    this.screen = { element }
    this.showStep()
  }

  private get current() {
    return this.lesson.steps[this.step]!
  }

  private showStep(): void {
    const step = this.current
    this.busy = false
    this.version++
    this.note.textContent = t('lesson.step', { n: this.step + 1, total: this.lesson.steps.length })
    this.board.show(fromDiagram(boardAt(this.lesson, this.step), 'dark'), { interactive: !!step.task, highlight: step.highlight, glow: step.glow })
    this.next = null
    if (step.task) this.pip.say(step.text, 'happy', this.taskButtons())
    // A step asking for a tap waits for it: Next comes with the praise.
    else if (step.touch) this.pip.say(step.text, 'happy')
    else this.pip.say(step.text, 'happy', [this.nextButton()])
  }

  /** While a task waits, a button sets the board back, in case the child is lost. */
  private taskButtons(): HTMLElement[] {
    return [button('lesson.again', () => this.showStep(), 'quiet')]
  }

  /** The Next button on show, if any; it glows once Pip has finished speaking. */
  private next: HTMLElement | null = null
  /** When the Next button on show appeared, from `performance.now()`. */
  private nextAt = 0

  private nextButton(): HTMLElement {
    const last = this.step === this.lesson.steps.length - 1
    const b = button(last ? 'lesson.finish' : 'lesson.next', () => (last ? this.finish() : this.advance()), 'primary after-pip')
    // Once the bounce ends, the glow comes back.
    b.addEventListener('animationend', (e) => {
      if (e.animationName === 'nudge') b.classList.remove('nudge')
    })
    queueMicrotask(() => b.focus())
    this.next = b
    this.nextAt = performance.now()
    return b
  }

  /** A tap on a board that takes no moves: the answer to a step asking for a square, else a nudge towards Next. */
  private tapped(sq: Square): void {
    const touch = this.current.touch
    // Once the step is answered, a tap points to Next as on a step that only explains.
    if (!touch || this.busy) return this.nudge()
    if (touchReached(touch.want, fromDiagram(boardAt(this.lesson, this.step), 'dark'), sq)) {
      this.busy = true
      this.board.mark([sq])
      playSound('right')
      this.pip.say(praise(), 'cheer', [this.nextButton()])
    } else {
      playSound('wrong')
      this.pip.say(touch.hint, 'hmm')
    }
  }

  /** A tap on the board while Next is on show: once Pip has finished, it goes on like Next; before, it knocks and points to Next. */
  private nudge(): void {
    const next = this.next
    const answer = answerTap({ nextShown: !!next?.isConnected, pipFinished: this.pip.finished(), shownForMs: performance.now() - this.nextAt })
    if (!next || answer === 'nothing') return
    if (answer === 'goOn') return next.click()
    playSound('nudge')
    this.pip.react('hmm')
    next.classList.remove('nudge')
    void next.offsetWidth
    next.classList.add('nudge')
  }

  private oops(o: Oops): void {
    playSound('wrong')
    this.pip.say(o, 'hmm', this.taskButtons())
  }

  private advance(): void {
    this.step++
    this.showStep()
  }

  private async moved(move: Move): Promise<void> {
    const task = this.current.task
    if (!task || this.busy) return
    this.busy = true
    this.board.setInteractive(false)
    const before = fromDiagram(boardAt(this.lesson, this.step), 'dark')
    const after = applyMove(before, move)
    const version = this.version
    await this.board.animate(move)
    if (version !== this.version) return
    this.board.show(after, { lastMove: move })
    if (goalReached(task.goal, before, move, after)) {
      playSound('right')
      this.pip.say(praise(), 'cheer', [this.nextButton()])
    } else {
      playSound('wrong')
      this.pip.say(task.hint, 'hmm', [button('lesson.again', () => this.showStep(), 'primary')])
    }
  }

  private finish(): void {
    const progress = updateProgress((p) => completeLesson(p, this.lesson.id))
    const next = firstNotDone(
      LESSONS.map((l) => l.id),
      progress.lessons,
    )
    const buttons = [next ? link('lesson.nextLesson', `#/checkers/lesson/${next}`, 'primary') : link('home.practice', '#/checkers/play', 'primary'), link('lesson.toList', '#/checkers/lessons')]
    playSound('win')
    this.pip.say('lesson.complete', 'cheer', buttons)
  }
}