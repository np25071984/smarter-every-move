// A chess game against one of Pip's friends (docs/SPEC.md §3).

import type { LevelId } from '../ai/levels'
import { seededRng, type Rng } from '../ai/rng'
import { startPosition, type Position, type Side } from '../chess/board'
import { addPosition, currentPosition, gameOutcome, opponentOpened, pickSide, startChessGame, takeBack, type ChessGame } from '../chess/game'
import { chessLevelById, CHESS_LEVELS } from '../chess/levels'
import { applyMove, inCheck, type DrawReason, type Move } from '../chess/moves'
import { addStop } from '../ai/coach'
import { afterMove, interruption, missedStop, NO_INTERRUPTIONS, suggestMove, type ChessHelpReason, type Interrupted } from '../chess/coach'
import { chooseMove } from '../chess/search'
import { loadProgress, updateProgress } from '../app/storage'
import { CHESS_LESSONS } from '../chess/lessonCatalog'
import { showsCoordinates } from '../chess/lessons'
import { t, type LineKey } from '../i18n/text'
import { changeGame, nextLevel, recordWin } from '../progress/progress'
import { oneAnswer } from './answer'
import { ChessBoardView } from './chessBoard'
import { OpponentChirps } from './chirps'
import { promotionChoices } from './chessPromotion'
import { h } from './dom'
import { button, page, type Screen } from './layout'
import { pagePip, type Mood } from './panda'
import { speaksAloud } from './everyMove'
import { childOutcome } from './opponentChirp'
import { FIRST_MOVE_MS, ICONS, levelName, WON_LINE } from './practice'
import { playSound } from './sounds'

/** How long the opponent seems to think before its move starts. */
const THINK_MS = 300
/** How long the child's turn lasts before the Help button starts to glow. */
const HELP_GLOW_MS = 10_000

const HELP_LINE: Record<ChessHelpReason, LineKey> = {
  mate: 'chess.help.mate',
  least: 'help.least',
  capture: 'help.capture',
  promote: 'chess.help.promote',
  trade: 'help.trade',
  check: 'chess.help.check',
  rescue: 'help.rescue',
  develop: 'chess.help.develop',
  safe: 'chess.help.safe',
}

const DRAW_LINE: Record<DrawReason, LineKey> = {
  stalemate: 'chess.draw.stalemate',
  material: 'chess.draw.material',
  quiet: 'chess.draw.quiet',
  repeat: 'practice.draw.repeat',
}

export function chessPlayScreen(id: string): Screen | null {
  if (!CHESS_LEVELS.some((l) => l.id === id)) return null
  return new ChessPlay(id as LevelId).screen
}

class ChessPlay {
  readonly screen: Screen
  private game: ChessGame = startChessGame(startPosition())
  /** The child's side, picked at random for each game; white moves first. */
  private side: Side = 'white'
  private timer: number | undefined
  private glowTimer: number | undefined
  /** Whether Help glows: the child has been on this turn for a while. */
  private helpGlows = false
  /** The opponent's last move, kept marked while the child thinks. */
  private lastReply: Move | null = null
  /** The lines Pip has said aloud this game, so those that come every move are said once (`speaksAloud`). */
  private said = new Set<LineKey>()
  /** What Pip has stopped this game, so it stops only a few moves and points out each free piece once. */
  private interrupted: Interrupted = NO_INTERRUPTIONS
  private over = false
  /** Counts restarts and take-backs, so a move still animating for an old position is dropped. */
  private version = 0
  /** True while the opponent's move is on its way; a move the child makes then waits in `queued`. */
  private replying = false
  /** True from the child's move until it is on the board, so a second tap can't play another. */
  private moving = false
  private queued: Move[] | null = null
  private readonly rng: Rng = seededRng(Date.now())
  private readonly pip = pagePip()
  private readonly chirps: OpponentChirps
  private readonly board = new ChessBoardView({
    onMove: (moves) => this.boardMove(moves),
    coordinates: showsCoordinates(CHESS_LESSONS, loadProgress().chess.lessons),
    onOops: (oops) => {
      playSound('wrong')
      this.pip.say(oops, 'hmm', this.buttons())
    },
  })

  constructor(private readonly level: LevelId) {
    this.chirps = new OpponentChirps(level, ICONS[level])
    this.screen = {
      element: page(h('span', {}, this.chirps.face, ' ', levelName(level)), '#/chess/play', null, h('main', { class: 'play' }, h('div', { class: 'board-wrap' }, this.board.element))),
      dispose: () => {
        window.clearTimeout(this.timer)
        window.clearTimeout(this.glowTimer)
        this.chirps.dispose()
      },
    }
    this.newGame()
  }

  private get pos(): Position {
    return currentPosition(this.game)
  }

  private buttons(): HTMLElement[] {
    const undo = button('practice.undo', () => this.undo(), 'quiet')
    undo.disabled = this.game.turns.length === 0 || this.pos.turn !== this.side || this.over
    // Wise Owl plays for real: no take-backs.
    const buttons = [...(chessLevelById(this.level).takeBack ? [undo] : []), button('practice.newGame', () => this.newGame(), 'quiet')]
    if (chessLevelById(this.level).coach && this.pos.turn === this.side && !this.over) {
      buttons.unshift(button('practice.help', () => this.help(), `help${this.helpGlows ? ' glow' : ''}`))
    }
    return buttons
  }

  /** Starts the child's turn: Pip says `line`, or warns of check, and Help glows if the child takes a while. */
  private yourTurn(line: LineKey = 'practice.yourTurn', mood: Mood = 'happy'): void {
    this.moving = false
    this.helpGlows = false
    this.tell(inCheck(this.pos) ? 'chess.check' : line, inCheck(this.pos) ? 'hmm' : mood, this.buttons())
    window.clearTimeout(this.glowTimer)
    if (!chessLevelById(this.level).coach) return
    this.glowTimer = window.setTimeout(() => {
      this.helpGlows = true
      this.screen.element.querySelector('.btn.help')?.classList.add('glow')
    }, HELP_GLOW_MS)
  }

  /** Lights up the move Pip suggests and says why; the child still plays it. */
  private help(): void {
    if (this.moving || this.replying) return
    const suggestion = suggestMove(this.pos)
    if (!suggestion) return
    window.clearTimeout(this.glowTimer)
    this.helpGlows = false
    const { move, reason } = suggestion
    this.board.show(this.pos, { interactive: true, lastMove: this.lastReply, highlight: [move.from, move.to] })
    this.pip.say(HELP_LINE[reason], 'happy', this.buttons())
  }

  /** Says `key`, or only shows it when it is a line Pip would say every move and has said this game (`speaksAloud`). */
  private tell(key: LineKey, mood: Mood, buttons: HTMLElement[]): void {
    if (!speaksAloud(key, this.said)) return this.pip.show(key, mood, buttons)
    this.said.add(key)
    this.pip.say(key, mood, buttons)
  }

  private newGame(): void {
    this.said.clear()
    this.interrupted = NO_INTERRUPTIONS
    this.side = pickSide(this.rng())
    this.chirps.newGame(this.rng())
    this.board.setFlipped(this.side === 'black')
    if (this.side === 'white') return this.reset(startChessGame(startPosition()), 'chess.youFirst')
    // Black: the opponent opens. Help and Take back stay off until the child's turn.
    this.reset(startChessGame(startPosition()), null)
    this.tell(`practice.thinking.${this.level}`, 'hmm', this.buttons())
    this.timer = window.setTimeout(() => void this.reply(), FIRST_MOVE_MS)
  }

  private undo(): void {
    this.reset(takeBack(this.game))
  }

  /** Starts from `game`, with Pip's line for the child's turn, or `null` when it is the opponent's. */
  private reset(game: ChessGame, line: LineKey | null = 'practice.yourTurn'): void {
    this.version++
    window.clearTimeout(this.timer)
    this.game = game
    this.over = false
    this.replying = false
    this.moving = false
    this.queued = null
    // A take-back undoes the positions the pointed-out pieces were seen in.
    this.interrupted = { ...this.interrupted, thisTurn: false, pointedOut: [] }
    this.lastReply = null
    window.clearTimeout(this.glowTimer)
    this.board.show(this.pos, { interactive: line !== null })
    if (line) this.yourTurn(line)
  }

  private boardMove(moves: Move[]): void {
    if (!this.replying) return this.childChose(moves)
    this.queued = moves
    this.board.setInteractive(false)
    this.board.mark([moves[0]!.from, moves[0]!.to])
  }

  /** A pawn reaching the last rank asks what it becomes; any other move is played. */
  private childChose(moves: Move[]): void {
    if (moves.length === 1) return void this.childMoved(moves[0]!)
    this.board.setInteractive(false)
    // A piece picked, the move animates; Cancel then must not hand the board back, nor any tap after a new game.
    const version = this.version
    const answer = oneAnswer(() => version === this.version)
    const cancel = button(
      'chess.promote.cancel',
      answer(() => {
        this.board.show(this.pos, { interactive: true, lastMove: this.lastReply })
        this.yourTurn()
      }),
      'quiet',
    )
    const choices = promotionChoices(moves, (move) => answer(() => void this.childMoved(move))())
    this.pip.say('chess.promote', 'happy', [...choices, cancel])
  }

  private async childMoved(move: Move): Promise<void> {
    if (this.over || this.pos.turn !== this.side || this.moving) return
    this.moving = true
    window.clearTimeout(this.glowTimer)
    const version = this.version
    const stop = chessLevelById(this.level).coach ? interruption(this.pos, move, this.interrupted) : null
    if (stop?.kind === 'missed') {
      // The move isn't played, and nothing is marked: finding the free piece is the child's to do.
      this.interrupted = missedStop(this.interrupted, stop.free)
      this.board.show(this.pos, { interactive: true, lastMove: this.lastReply })
      return this.yourTurn('chess.freeCapture', 'hmm')
    }
    this.board.setInteractive(false)
    await this.board.animate(move)
    if (version !== this.version) return
    const after = applyMove(this.pos, move)
    if (!stop) return this.play(move, after)
    this.interrupted = addStop(this.interrupted)
    const answer = oneAnswer(() => version === this.version)
    const play = answer(() => this.play(move, after))
    const back = answer(() => {
      this.board.show(this.pos, { interactive: true, lastMove: this.lastReply })
      this.yourTurn()
    })
    // The move stays on the board, unplayed, until the child decides.
    const { warning } = stop
    this.board.show(after, { lastMove: move, danger: [warning.lost], threat: [warning.reply.from] })
    // en.test.ts checks every coached level has this line.
    this.pip.say(`practice.careful.${this.level}` as LineKey, 'hmm', [button('practice.moveAnyway', play, 'primary'), button('practice.tryAnother', back)])
  }

  /** Plays the child's move, already shown on the board, and starts the opponent's turn. */
  private play(move: Move, after: Position): void {
    this.interrupted = afterMove({ ...this.interrupted, thisTurn: false }, move)
    this.game = addPosition(this.game, after, true)
    this.board.show(this.pos, { lastMove: move })
    this.chirps.moved({ byChild: true, captures: move.capture === null ? 0 : 1, crowns: !!move.promotion, outcome: childOutcome(gameOutcome(this.game), this.side) })
    if (this.ended()) return
    this.tell(`practice.thinking.${this.level}`, 'hmm', this.buttons())
    // In a timeout, so the page draws the child's move before the search runs.
    this.timer = window.setTimeout(() => void this.reply(), THINK_MS)
  }

  private async reply(): Promise<void> {
    const version = this.version
    const move = chooseMove(this.pos, chessLevelById(this.level), this.rng)
    this.chirps.replyStarts()
    const next = addPosition(this.game, applyMove(this.pos, move), false)
    this.replying = true
    // While the reply moves, the child can already pick their next move from the position after it.
    if (gameOutcome(next).kind === 'playing') this.board.prepare(currentPosition(next))
    await this.board.animate(move)
    if (version !== this.version) return
    this.replying = false
    this.game = next
    this.chirps.moved({ byChild: false, captures: move.capture === null ? 0 : 1, crowns: !!move.promotion, outcome: childOutcome(gameOutcome(this.game), this.side) })
    this.lastReply = move
    this.interrupted = afterMove(this.interrupted, move)
    const queued = this.queued
    this.queued = null
    this.board.show(this.pos, { interactive: !queued, lastMove: move, keepSelection: true })
    if (this.ended()) return
    this.moving = false
    if (queued) return this.childChose(queued)
    // After the opponent's opening move, Pip says why the child didn't start.
    this.yourTurn(opponentOpened(this.game) ? 'chess.blackFirst' : 'practice.yourTurn')
  }

  /** Shows the result once the game is over; true if it is. */
  private ended(): boolean {
    const result = gameOutcome(this.game)
    if (result.kind === 'playing') return false
    this.over = true
    window.clearTimeout(this.glowTimer)
    this.board.setInteractive(false)
    const again = button('practice.newGame', () => this.newGame(), 'primary')
    const other = h('a', { class: 'btn', href: '#/chess/play' }, t('practice.otherOpponent'))
    if (result.kind === 'draw') this.pip.say(DRAW_LINE[result.why], 'hmm', [again, other])
    else if (result.winner === this.side) {
      updateProgress((p) => changeGame(p, 'chess', (g) => recordWin(g, this.level)))
      const next = nextLevel(this.level)
      playSound('win')
      const buttons = next ? [h('a', { class: 'btn primary', href: `#/chess/play/${next}` }, `${ICONS[next]} ${levelName(next)}`), again] : [again, other]
      this.pip.say(WON_LINE[this.level], 'cheer', buttons)
    } else {
      playSound('lose')
      this.pip.say(`practice.lost.${this.level}`, 'hmm', [again, other])
    }
    return true
  }
}
