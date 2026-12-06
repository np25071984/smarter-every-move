// A chess game against one of Pip's friends (docs/VISION.md §4.9).

import type { LevelId } from '../ai/levels'
import { seededRng, type Rng } from '../ai/rng'
import { startPosition, type Kind, type Position } from '../chess/board'
import { addPosition, currentPosition, gameOutcome, startChessGame, takeBack, type ChessGame } from '../chess/game'
import { chessLevelById, CHESS_LEVELS } from '../chess/levels'
import { applyMove, inCheck, type DrawReason, type Move } from '../chess/moves'
import { chooseMove } from '../chess/search'
import { updateProgress } from '../app/storage'
import { t, type LineKey, type TextKey } from '../i18n/text'
import { changeGame, nextLevel, recordWin } from '../progress/progress'
import { ChessBoardView, glyph } from './chessBoard'
import { h } from './dom'
import { button, page, type Screen } from './layout'
import { createPip } from './panda'
import { ICONS, levelName, WON_LINE } from './practice'
import { playSound } from './sounds'

/** How long the opponent seems to think before its move starts. */
const THINK_MS = 300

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
  private timer: number | undefined
  private over = false
  /** Counts restarts and take-backs, so a move still animating for an old position is dropped. */
  private version = 0
  /** True while the opponent's move is on its way; a move the child makes then waits in `queued`. */
  private replying = false
  /** True from the child's move until it is on the board, so a second tap can't play another. */
  private moving = false
  private queued: Move[] | null = null
  private readonly rng: Rng = seededRng(Date.now())
  private readonly pip = createPip()
  private readonly board = new ChessBoardView({
    onMove: (moves) => this.boardMove(moves),
    onOops: (oops) => {
      playSound('wrong')
      this.pip.say(oops, 'hmm', this.buttons())
    },
  })

  constructor(private readonly level: LevelId) {
    this.screen = {
      element: page(`${ICONS[level]} ${levelName(level)}`, '#/chess/play', null, h('main', { class: 'play' }, h('div', { class: 'board-wrap' }, this.board.element), this.pip.element)),
      dispose: () => window.clearTimeout(this.timer),
    }
    this.newGame()
  }

  private get pos(): Position {
    return currentPosition(this.game)
  }

  private buttons(): HTMLElement[] {
    const undo = button('practice.undo', () => this.undo(), 'quiet')
    undo.disabled = this.game.turns.length === 0 || this.pos.turn !== 'white' || this.over
    return [undo, button('practice.newGame', () => this.newGame(), 'quiet')]
  }

  private yourTurn(): void {
    this.pip.say(inCheck(this.pos) ? 'chess.check' : 'practice.yourTurn', inCheck(this.pos) ? 'hmm' : 'happy', this.buttons())
  }

  private newGame(): void {
    this.reset(startChessGame(startPosition()))
  }

  private undo(): void {
    this.reset(takeBack(this.game))
  }

  private reset(game: ChessGame): void {
    this.version++
    window.clearTimeout(this.timer)
    this.game = game
    this.over = false
    this.replying = false
    this.moving = false
    this.queued = null
    this.board.show(this.pos, { interactive: true })
    this.yourTurn()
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
    const choice = (kind: Kind) => {
      const move = moves.find((m) => m.promotion === kind)!
      return h('button', { class: 'btn promote', type: 'button', onclick: () => void this.childMoved(move) }, h('span', { class: 'glyph', 'aria-hidden': 'true' }, glyph(kind)), ' ', t(`chess.piece.${kind}` as TextKey))
    }
    const cancel = button('chess.promote.cancel', () => {
      this.board.show(this.pos, { interactive: true })
      this.yourTurn()
    }, 'quiet')
    this.pip.say('chess.promote', 'happy', [choice('queen'), choice('rook'), choice('bishop'), choice('knight'), cancel])
  }

  private async childMoved(move: Move): Promise<void> {
    if (this.over || this.pos.turn !== 'white' || this.moving) return
    this.moving = true
    const version = this.version
    this.board.setInteractive(false)
    await this.board.animate(move)
    if (version !== this.version) return
    this.game = addPosition(this.game, applyMove(this.pos, move), true)
    this.moving = false
    this.board.show(this.pos, { lastMove: move })
    if (this.ended()) return
    this.pip.say(`practice.thinking.${this.level}`, 'hmm', this.buttons())
    // In a timeout, so the page draws the child's move before the search runs.
    this.timer = window.setTimeout(() => void this.reply(), THINK_MS)
  }

  private async reply(): Promise<void> {
    const version = this.version
    const move = chooseMove(this.pos, chessLevelById(this.level), this.rng)
    const next = addPosition(this.game, applyMove(this.pos, move), false)
    this.replying = true
    // While the reply moves, the child can already pick their next move from the position after it.
    if (gameOutcome(next).kind === 'playing') this.board.prepare(currentPosition(next))
    await this.board.animate(move)
    if (version !== this.version) return
    this.replying = false
    this.game = next
    const queued = this.queued
    this.queued = null
    this.board.show(this.pos, { interactive: !queued, lastMove: move, keepSelection: true })
    if (this.ended()) return
    if (queued) return this.childChose(queued)
    this.yourTurn()
  }

  /** Shows the result once the game is over; true if it is. */
  private ended(): boolean {
    const result = gameOutcome(this.game)
    if (result.kind === 'playing') return false
    this.over = true
    this.board.setInteractive(false)
    const again = button('practice.newGame', () => this.newGame(), 'primary')
    const other = h('a', { class: 'btn', href: '#/chess/play' }, t('practice.otherOpponent'))
    if (result.kind === 'draw') this.pip.say(DRAW_LINE[result.why], 'hmm', [again, other])
    else if (result.winner === 'white') {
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
