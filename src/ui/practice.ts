// Practice games against the AI's levels (docs/VISION.md §4.3).

import { levelById, LEVELS, type LevelId } from '../ai/levels'
import { seededRng, type Rng } from '../ai/rng'
import { suggestMove, warnMove } from '../ai/coach'
import { chooseMove } from '../ai/search'
import { loadProgress, updateProgress } from '../app/storage'
import { t, type LineKey, type TextKey } from '../i18n/text'
import { nextLevel, recordWin } from '../progress/progress'
import { squareName, startPosition, type Position } from '../rules/board'
import { applyMove, outcome, type Move } from '../rules/moves'
import { BoardView } from './board'
import { h } from './dom'
import { button, page, type Screen } from './layout'
import { createPip } from './panda'
import { playSound } from './sounds'

/** How long the AI seems to think, so the child sees its move coming. */
const THINK_MS = 700
/** How long the child's turn lasts before the Help button starts to glow. */
const HELP_GLOW_MS = 10_000

const ICONS: Record<LevelId, string> = { sloth: '🦥', fox: '🦊', owl: '🦉' }
/** What Pip says after a win against each level: the suggestion of the next one. */
const WON_LINE: Record<LevelId, LineKey> = { sloth: 'practice.won.fox', fox: 'practice.won.owl', owl: 'practice.won.last' }
const levelName = (id: LevelId): string => t(`practice.level.${id}` as TextKey)

export function opponentListScreen(): Screen {
  const wins = loadProgress().wins
  // Suggest the first level not yet beaten.
  const suggested = LEVELS.find((l) => wins[l.id] === 0)?.id
  const cards = LEVELS.map((level) =>
    h(
      'a',
      { class: `card opponent${level.id === suggested ? ' next' : ''}`, href: `#/play/${level.id}` },
      h('span', { class: 'icon', 'aria-hidden': 'true' }, ICONS[level.id]),
      h('b', {}, levelName(level.id)),
      h('span', {}, t(`practice.level.${level.id}.about` as TextKey)),
      h('span', { class: 'wins' }, t('practice.wins', { n: wins[level.id] })),
    ),
  )
  return { element: page(t('practice.title'), '#/', null, h('p', { class: 'lead' }, t('practice.choose')), h('nav', { class: 'cards' }, ...cards)) }
}

export function practiceScreen(id: string): Screen {
  if (!LEVELS.some((l) => l.id === id)) return opponentListScreen()
  return new PracticeGame(id as LevelId).screen
}

class PracticeGame {
  readonly screen: Screen
  private pos: Position = startPosition()
  /** Positions at the start of each of the child's turns, for taking a move back. */
  private history: Position[] = []
  private timer: number | undefined
  private glowTimer: number | undefined
  /** The opponent's last move, kept marked while the child thinks. */
  private lastReply: Move | null = null
  /** True from the child's move until it is played or taken back, so Help and a second move wait. */
  private moving = false
  /** Whether Help glows: the child has been on this turn for a while. */
  private helpGlows = false
  private over = false
  /** Counts restarts and take-backs, so a move still animating for an old position is dropped. */
  private version = 0
  private readonly rng: Rng = seededRng(Date.now())
  private readonly pip = createPip()
  private readonly board = new BoardView({ onMove: (m) => void this.childMoved(m), onOops: (o) => {
      playSound('wrong')
      this.pip.say(o, 'hmm', this.buttons())
    }, })

  constructor(private readonly level: LevelId) {
    const name = `${ICONS[level]} ${levelName(level)}`
    this.screen = {
      element: page(name, '#/play', null, h('main', { class: 'play' }, h('div', { class: 'board-wrap' }, this.board.element), this.pip.element)),
      dispose: () => {
        window.clearTimeout(this.timer)
        window.clearTimeout(this.glowTimer)
      },
    }
    this.newGame()
  }

  private buttons(): HTMLElement[] {
    const undo = button('practice.undo', () => this.takeBack(), 'quiet')
    undo.disabled = this.history.length === 0 || this.pos.turn !== 'dark'
    const buttons = [undo, button('practice.newGame', () => this.newGame(), 'quiet')]
    if (levelById(this.level).coach && this.pos.turn === 'dark' && !this.over) {
      buttons.unshift(button('practice.help', () => this.help(), `help${this.helpGlows ? ' glow' : ''}`))
    }
    return buttons
  }

  /** Starts the child's turn: Pip says so, and Help glows if the child takes a while. */
  private yourTurn(): void {
    window.clearTimeout(this.glowTimer)
    this.helpGlows = false
    this.moving = false
    this.pip.say('practice.yourTurn', 'happy', this.buttons())
    if (!levelById(this.level).coach) return
    this.glowTimer = window.setTimeout(() => {
      this.helpGlows = true
      this.screen.element.querySelector('.btn.help')?.classList.add('glow')
    }, HELP_GLOW_MS)
  }

  /** Lights up the move Pip suggests and says why; the child still plays it. */
  private help(): void {
    if (this.moving) return
    const suggestion = suggestMove(this.pos)
    if (!suggestion) return
    window.clearTimeout(this.glowTimer)
    this.helpGlows = false
    const { move, reason } = suggestion
    this.board.show(this.pos, { interactive: true, lastMove: this.lastReply, highlight: [move.from, ...move.path].map(squareName) })
    this.pip.say(`help.${reason}`, 'happy', this.buttons())
  }

  private newGame(): void {
    this.version++
    window.clearTimeout(this.timer)
    this.pos = startPosition()
    this.lastReply = null
    this.history = []
    this.over = false
    this.board.show(this.pos, { interactive: true })
    this.yourTurn()
  }

  private takeBack(): void {
    const previous = this.history.pop()
    if (!previous) return
    this.version++
    window.clearTimeout(this.timer)
    this.pos = previous
    this.lastReply = null
    this.over = false
    this.board.show(this.pos, { interactive: true })
    this.yourTurn()
  }

  private async childMoved(move: Move): Promise<void> {
    if (this.over || this.pos.turn !== 'dark' || this.moving) return
    this.moving = true
    window.clearTimeout(this.glowTimer)
    const version = this.version
    const warning = levelById(this.level).coach ? warnMove(this.pos, move) : null
    this.board.setInteractive(false)
    await this.board.animate(move)
    if (version !== this.version) return
    const after = applyMove(this.pos, move)
    if (!warning) return this.play(move, after)
    // The move stays on the board, unplayed, with the danger marked, until the child decides.
    this.board.show(after, { lastMove: move, danger: warning.lost, threat: [warning.reply.from] })
    // en.test.ts checks every coached level has this line.
    this.pip.say(`practice.careful.${this.level}` as LineKey, 'hmm', [
      button('practice.moveAnyway', () => this.play(move, after), 'primary'),
      button('practice.tryAnother', () => {
        this.board.show(this.pos, { interactive: true, lastMove: this.lastReply })
        this.yourTurn()
      }),
    ])
  }

  /** Plays the child's move, already shown on the board, and starts the opponent's turn. */
  private play(move: Move, after: Position): void {
    this.history.push(this.pos)
    this.pos = after
    this.board.show(this.pos, { lastMove: move })
    if (this.ended()) return
    this.pip.say(`practice.thinking.${this.level}`, 'hmm', this.buttons())
    this.timer = window.setTimeout(() => void this.aiMove(), THINK_MS)
  }

  private async aiMove(): Promise<void> {
    const version = this.version
    const move = chooseMove(this.pos, levelById(this.level), this.rng)
    await this.board.animate(move)
    if (version !== this.version) return
    this.pos = applyMove(this.pos, move)
    this.lastReply = move
    this.board.show(this.pos, { interactive: true, lastMove: move })
    if (!this.ended()) this.yourTurn()
  }

  /** Shows the result once the game is over; true if it is. */
  private ended(): boolean {
    const result = outcome(this.pos)
    if (result.kind === 'playing') return false
    this.over = true
    this.board.setInteractive(false)
    const again = button('practice.newGame', () => this.newGame(), 'primary')
    const other = h('a', { class: 'btn', href: '#/play' }, t('practice.otherOpponent'))
    if (result.kind === 'draw') this.pip.say('practice.draw', 'hmm', [again, other])
    else if (result.winner === 'dark') {
      updateProgress((p) => recordWin(p, this.level))
      const next = nextLevel(this.level)
      playSound('win')
      const buttons = next ? [h('a', { class: 'btn primary', href: `#/play/${next}` }, `${ICONS[next]} ${levelName(next)}`), again] : [again, other]
      this.pip.say(WON_LINE[this.level], 'cheer', buttons)
    } else {
      playSound('lose')
      this.pip.say(`practice.lost.${this.level}`, 'hmm', [again, other])
    }
    return true
  }
}