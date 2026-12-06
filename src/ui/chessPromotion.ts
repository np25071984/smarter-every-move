// The buttons that ask what a pawn on the last rank becomes, in a game, a lesson or a puzzle.

import type { Kind } from '../chess/board'
import type { Move } from '../chess/moves'
import { t, type TextKey } from '../i18n/text'
import { glyph } from './chessBoard'
import { h } from './dom'

const CHOICES: Kind[] = ['queen', 'rook', 'bishop', 'knight']

/** One button per piece the pawn can become; `pick` gets that promotion among `moves`. */
export function promotionChoices(moves: readonly Move[], pick: (move: Move) => void): HTMLElement[] {
  return CHOICES.map((kind) => {
    const move = moves.find((m) => m.promotion === kind)!
    return h(
      'button',
      { class: 'btn promote', type: 'button', onclick: () => pick(move) },
      h('span', { class: 'glyph', 'aria-hidden': 'true' }, glyph(kind)),
      ' ',
      t(`chess.piece.${kind}` as TextKey),
    )
  })
}
