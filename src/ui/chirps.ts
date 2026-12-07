// The opponent's chirps in a game and its emoji's reaction in the header (docs/IMPLEMENTATION.md §7).

import type { LevelId } from '../ai/levels'
import { h } from './dom'
import { chirperOf, hmmReply, moveChirp, type MoveFacts } from './opponentChirp'
import { playChirp, type Chirp } from './sounds'

/** How long the good-sport chirp waits, so the win's fanfare ends first. */
const AFTER_FANFARE_MS = 900

export class OpponentChirps {
  /** The opponent's emoji, for the header; it reacts to each chirp. */
  readonly face: HTMLElement
  private replies = 0
  private hmmAt = 0
  private timer: number | undefined

  constructor(
    private readonly level: LevelId,
    icon: string,
  ) {
    this.face = h('span', { class: 'opponent-face' }, icon)
  }

  /** Starts a game: the "hmm" falls on another early reply. */
  newGame(random: number): void {
    window.clearTimeout(this.timer)
    this.replies = 0
    this.hmmAt = hmmReply(random)
  }

  /** The opponent starts a reply. */
  replyStarts(): void {
    if (++this.replies === this.hmmAt) this.chirp('thinking')
  }

  /** A move has landed. */
  moved(move: MoveFacts): void {
    const chirp = moveChirp(move)
    if (chirp === 'goodSport') this.timer = window.setTimeout(() => this.chirp(chirp), AFTER_FANFARE_MS)
    else if (chirp) this.chirp(chirp)
  }

  dispose(): void {
    window.clearTimeout(this.timer)
  }

  private chirp(chirp: Chirp): void {
    const chirper = chirperOf(this.level)
    if (!chirper) return
    playChirp(chirper, chirp)
    // Restarts the reaction, even when the same one is still playing.
    this.face.className = 'opponent-face'
    void this.face.offsetWidth
    this.face.classList.add(chirp)
  }
}
