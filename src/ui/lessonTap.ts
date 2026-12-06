// What a tap on a lesson board that takes no moves does (docs/SPEC.md §2). Pure, so it is tested without a page.

/** How long Next must have been on show before a tap on the board goes on, so a second finger or a palm can't skip a step just shown. */
export const SETTLE_MS = 600

export type TapAnswer = 'nothing' | 'knock' | 'goOn'

/** Nothing without a Next button; going on once Pip has finished and Next has settled; else a knock that points to Next. */
export function answerTap(tap: { nextShown: boolean; pipFinished: boolean; shownForMs: number }): TapAnswer {
  if (!tap.nextShown) return 'nothing'
  return tap.pipFinished && tap.shownForMs >= SETTLE_MS ? 'goOn' : 'knock'
}
