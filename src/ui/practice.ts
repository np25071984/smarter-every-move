// Practice games against the AI's levels (docs/SPEC.md §3).

import { levelById, LEVELS, type LevelId } from '../ai/levels'
import { seededRng, type Rng } from '../ai/rng'
import { addStop, interruption, nextTurn, NO_STOPS, suggestMove } from '../ai/coach'
import { chooseMove } from '../ai/search'
import { loadProgress, updateProgress } from '../app/storage'
import { t, type LineKey, type TextKey } from '../i18n/text'
import { gameProgress, nextLevel, recordWin, suggestedLevel, type GameId } from '../progress/progress'
import { rowOf, crownRow, squareName, startPosition, type Position, type Side, type Square } from '../rules/board'
import { addPosition, afterReply, currentPosition, gameOutcome, opponentOpened, pickSide, startGame, takeBack, type GameRecord } from '../rules/game'
import { applyMove, type Move } from '../rules/moves'
import { oneAnswer } from './answer'
import { BoardView } from './board'
import { OpponentChirps } from './chirps'
import { h } from './dom'
import { button, page, type Screen } from './layout'
import { pagePip, type Mood } from './panda'
import { speaksAloud } from './everyMove'
import { childOutcome } from './opponentChirp'
import { playSound } from './sounds'
import { trailOf, type Trail } from './trail'

/** How long the AI seems to think, so the child sees its move coming. */
const THINK_MS = 300
/** How long the opponent waits before opening a game, so the child sees the board first. */
export const FIRST_MOVE_MS = 1200
/** How long the child's turn lasts before the Help button starts to glow. */
const HELP_GLOW_MS = 10_000

export const ICONS: Record<LevelId, string> = { sloth: '🦥', fox: '🦊', owl: '🦉' }
/** What Pip says after a win against each level: the suggestion of the next one. */
export const WON_LINE: Record<LevelId, LineKey> = { sloth: 'practice.won.fox', fox: 'practice.won.owl', owl: 'practice.won.last' }
export const levelName = (id: LevelId): string => t(`practice.level.${id}` as TextKey)
const moveSquares = (move: Move): Square[] => [move.from, ...move.path]
/** Whether `move` crowns a man in `pos`. */
const crowns = (pos: Position, move: Move): boolean => {
  const piece = pos.board[move.from]
  return !!piece && !piece.king && rowOf(move.path[move.path.length - 1]!) === crownRow(piece.side)
}

/** The friends to play against in `game`, with the wins against each. */
export function opponentListScreen(game: GameId): Screen {
  const progress = gameProgress(loadProgress(), game)
  const wins = progress.wins
  const suggested = suggestedLevel(progress)
  const cards = LEVELS.map((level) =>
    h(
      'a',
      { class: `card opponent${level.id === suggested ? ' next' : ''}`, href: `#/${game}/play/${level.id}` },
      h('span', { class: 'icon', 'aria-hidden': 'true' }, ICONS[level.id]),
      h('b', {}, levelName(level.id)),
      h('span', {}, t(`practice.level.${level.id}.about` as TextKey)),
      h('span', { class: 'wins' }, t('practice.wins', { n: wins[level.id] })),
    ),
  )
  const play = suggested ? [h('a', { class: 'btn primary', href: `#/${game}/play/${suggested}` }, `${ICONS[suggested]} ${t('practice.suggest', { name: levelName(suggested) })}`)] : []
  pagePip().say(suggested ? `practice.pick.${suggested}` : 'practice.pick.all', 'happy', play)
  return { element: page(t(`practice.title.${game}`), `#/${game}`, null, h('nav', { class: 'cards' }, ...cards)) }
}

export function practiceScreen(id: string): Screen {
  if (!LEVELS.some((l) => l.id === id)) return opponentListScreen('checkers')
  return new PracticeGame(id as LevelId).screen
}

class PracticeGame {
  readonly screen: Screen
  private game: GameRecord = startGame(startPosition())
  /** The child's side, picked at random for each game; dark moves first. */
  private side: Side = 'dark'
  /** A move the child made while the opponent's was still playing, to play once it ends. */
  private queued: Move | null = null
  /** True while the opponent's move is on its way, from the child's move to the end of the animation. */
  private replying = false
  private timer: number | undefined
  private glowTimer: number | undefined
  /** The opponent's last move, kept marked while the child thinks. */
  /** The opponent's last move, drawn on the board until the child moves. */
  private lastReply: Trail | null = null
  /** The lines Pip has said aloud this game, so those that come every move are said once (`speaksAloud`). */
  private said = new Set<LineKey>()
  /** The child's moves Pip has stopped with a warning this game (`interruption`). */
  private stops = NO_STOPS
  /** True from the child's move until it is played or taken back, so Help and a second move wait. */
  private moving = false
  /** Whether Help glows: the child has been on this turn for a while. */
  private helpGlows = false
  private over = false
  /** Counts restarts and take-backs, so a move still animating for an old position is dropped. */
  private version = 0
  private readonly rng: Rng = seededRng(Date.now())
  private readonly pip = pagePip()
  private readonly chirps: OpponentChirps
  private readonly board = new BoardView({ onMove: (m) => this.boardMove(m), onOops: (o) => {
      playSound('wrong')
      this.pip.say(o, 'hmm', this.buttons())
    }, })

  constructor(private readonly level: LevelId) {
    this.chirps = new OpponentChirps(level, ICONS[level])
    this.screen = {
      element: page(h('span', {}, this.chirps.face, ' ', levelName(level)), '#/checkers/play', null, h('main', { class: 'play' }, h('div', { class: 'board-wrap' }, this.board.element))),
      dispose: () => {
        window.clearTimeout(this.timer)
        window.clearTimeout(this.glowTimer)
        this.chirps.dispose()
      },
    }
    this.newGame()
  }

  private buttons(): HTMLElement[] {
    const undo = button('practice.undo', () => this.takeBack(), 'quiet')
    undo.disabled = this.game.turns.length === 0 || this.pos.turn !== this.side
    // Wise Owl plays for real: no take-backs.
    const buttons = [...(levelById(this.level).takeBack ? [undo] : []), button('practice.newGame', () => this.newGame(), 'quiet')]
    if (levelById(this.level).coach && this.pos.turn === this.side && !this.over) {
      buttons.unshift(button('practice.help', () => this.help(), `help${this.helpGlows ? ' glow' : ''}`))
    }
    return buttons
  }

  /** Starts the child's turn: Pip says so, and Help glows if the child takes a while. */
  private yourTurn(line: LineKey = 'practice.yourTurn'): void {
    this.helpGlows = false
    this.moving = false
    this.tell(line, 'happy', this.buttons())
    this.startGlow()
  }

  /** Makes Help glow if the child is still on this turn after a while. */
  private startGlow(): void {
    window.clearTimeout(this.glowTimer)
    this.helpGlows = false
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
    this.board.show(this.pos, { interactive: true, lastMove: this.lastReply?.move, trail: this.lastReply, highlight: moveSquares(move).map(squareName) })
    this.pip.say(`help.${reason}`, 'happy', this.buttons())
  }

  /** Says `key`, or only shows it when it is a line Pip would say every move and has said this game (`speaksAloud`). */
  private tell(key: LineKey, mood: Mood, buttons: HTMLElement[]): void {
    if (!speaksAloud(key, this.said)) return this.pip.show(key, mood, buttons)
    this.said.add(key)
    this.pip.say(key, mood, buttons)
  }

  private newGame(): void {
    this.version++
    this.said.clear()
    this.stops = NO_STOPS
    window.clearTimeout(this.timer)
    this.game = startGame(startPosition())
    this.side = pickSide(this.rng())
    this.chirps.newGame(this.rng())
    this.lastReply = null
    this.queued = null
    this.replying = false
    this.moving = false
    this.over = false
    window.clearTimeout(this.glowTimer)
    this.board.setFlipped(this.side === 'light')
    if (this.side === 'dark') {
      this.board.show(this.pos, { interactive: true })
      return this.yourTurn('practice.youFirst')
    }
    // Light: the opponent opens. Help and Take back stay off until the child's turn.
    this.board.show(this.pos)
    this.tell(`practice.thinking.${this.level}`, 'hmm', this.buttons())
    this.timer = window.setTimeout(() => void this.aiMove(), FIRST_MOVE_MS)
  }

  private takeBack(): void {
    if (this.game.turns.length === 0) return
    this.version++
    window.clearTimeout(this.timer)
    this.game = takeBack(this.game)
    this.stops = nextTurn(this.stops)
    this.lastReply = null
    this.queued = null
    this.replying = false
    this.over = false
    this.board.show(this.pos, { interactive: true })
    this.yourTurn()
  }

  private boardMove(move: Move): void {
    if (!this.replying) return void this.childMoved(move)
    this.queued = move
    this.board.setInteractive(false)
    this.board.mark(moveSquares(move))
  }

  private async childMoved(move: Move): Promise<void> {
    if (this.over || this.pos.turn !== this.side || this.moving) return
    this.moving = true
    window.clearTimeout(this.glowTimer)
    const version = this.version
    const warning = levelById(this.level).coach ? interruption(this.pos, move, this.stops) : null
    this.board.setInteractive(false)
    await this.board.animate(move)
    if (version !== this.version) return
    const after = applyMove(this.pos, move)
    if (!warning) return this.play(move, after)
    this.stops = addStop(this.stops)
    // The move stays on the board, unplayed, with the danger marked, until the child decides.
    this.board.show(after, { lastMove: move, danger: warning.lost, threat: [warning.reply.from] })
    // en.test.ts checks every coached level has this line.
    const answer = oneAnswer(() => version === this.version)
    this.pip.say(`practice.careful.${this.level}` as LineKey, 'hmm', [
      button('practice.moveAnyway', answer(() => this.play(move, after)), 'primary'),
      button(
        'practice.tryAnother',
        answer(() => {
          this.board.show(this.pos, { interactive: true, lastMove: this.lastReply?.move, trail: this.lastReply })
          this.yourTurn()
        }),
      ),
    ])
  }

  /** Plays the child's move, already shown on the board, and starts the opponent's turn. */
  private play(move: Move, after: Position): void {
    const before = this.pos
    this.stops = nextTurn(this.stops)
    this.game = addPosition(this.game, after, true)
    this.board.show(this.pos, { lastMove: move })
    this.chirps.moved({ byChild: true, captures: move.captures.length, crowns: crowns(before, move), outcome: childOutcome(gameOutcome(this.game), this.side) })
    if (this.ended()) return
    this.tell(`practice.thinking.${this.level}`, 'hmm', this.buttons())
    // In a timeout, so the page draws the child's move before the search runs.
    this.timer = window.setTimeout(() => void this.aiMove(), THINK_MS)
  }

  private get pos(): Position {
    return currentPosition(this.game)
  }

  private async aiMove(): Promise<void> {
    const version = this.version
    const move = chooseMove(this.pos, levelById(this.level), this.rng)
    this.chirps.replyStarts()
    const trail = trailOf(this.pos, move)
    const next = addPosition(this.game, applyMove(this.pos, move), false)
    // While the reply moves, the child can already pick their next move from the position after it.
    this.replying = true
    if (gameOutcome(next).kind === 'playing') this.board.prepare(currentPosition(next))
    await this.board.animate(move, levelById(this.level).slowMoves)
    if (version !== this.version) return
    this.replying = false
    const crowned = crowns(this.pos, move)
    this.game = next
    this.chirps.moved({ byChild: false, captures: move.captures.length, crowns: crowned, outcome: childOutcome(gameOutcome(this.game), this.side) })
    this.lastReply = trail
    const queued = this.queued
    this.queued = null
    this.board.show(this.pos, { interactive: !queued, lastMove: move, trail, keepSelection: true, highlight: queued ? moveSquares(queued).map(squareName) : [] })
    if (this.ended()) return
    this.moving = false
    const step = afterReply(this.game, queued !== null)
    if (step === 'offerDraw') return this.offerDraw(queued)
    if (step === 'playQueued' && queued) return void this.childMoved(queued)
    // After the opponent's opening move, Pip says why the child didn't start.
    this.yourTurn(opponentOpened(this.game) ? 'practice.lightFirst' : 'practice.yourTurn')
  }

  /** After a long stretch with nothing captured, Pip offers to end the game as a draw; a move picked early waits for the answer. */
  private offerDraw(queued: Move | null): void {
    this.pip.say('practice.offerDraw', 'hmm', [
      button('practice.acceptDraw', () => this.finish('practice.draw'), 'primary'),
      button('practice.keepPlaying', () => (queued ? void this.childMoved(queued) : this.yourTurn())),
      ...this.buttons(),
    ])
    if (!queued) this.startGlow()
  }

  /** Ends the game as a draw, with Pip saying why. */
  private finish(why: LineKey): void {
    window.clearTimeout(this.glowTimer)
    this.over = true
    this.board.setInteractive(false)
    this.board.mark([])
    this.pip.say(why, 'hmm', [button('practice.newGame', () => this.newGame(), 'primary'), h('a', { class: 'btn', href: '#/checkers/play' }, t('practice.otherOpponent'))])
  }

  /** Shows the result once the game is over; true if it is. */
  private ended(): boolean {
    const result = gameOutcome(this.game)
    if (result.kind === 'playing') return false
    if (result.kind === 'draw') {
      this.finish(result.why === 'quiet' ? 'practice.draw' : 'practice.draw.repeat')
      return true
    }
    this.over = true
    this.board.setInteractive(false)
    const again = button('practice.newGame', () => this.newGame(), 'primary')
    const other = h('a', { class: 'btn', href: '#/checkers/play' }, t('practice.otherOpponent'))
    if (result.winner === this.side) {
      updateProgress((p) => recordWin(p, this.level))
      const next = nextLevel(this.level)
      playSound('win')
      const buttons = next ? [h('a', { class: 'btn primary', href: `#/checkers/play/${next}` }, `${ICONS[next]} ${levelName(next)}`), again] : [again, other]
      this.pip.say(WON_LINE[this.level], 'cheer', buttons)
    } else {
      playSound('lose')
      this.pip.say(`practice.lost.${this.level}`, 'hmm', [again, other])
    }
    return true
  }
}