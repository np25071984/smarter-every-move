// Buttons that answer one question: the first tap on any of them counts, later taps do nothing.

/**
 * Wraps each handler of one question so only the first tap among them runs, and only while `valid()`
 * holds, such as while the game is still at the position the question was asked in.
 */
export function oneAnswer(valid: () => boolean = () => true): (handler: () => void) => () => void {
  let answered = false
  return (handler) => () => {
    if (answered || !valid()) return
    answered = true
    handler()
  }
}
