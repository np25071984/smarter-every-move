// Which screen is on show, so something a screen started late, such as an opponent's reply, can tell it has been left.

export interface ScreenClock {
  /** A new screen is shown. */
  arrive(): void
  /** For the screen on show now: a check that stays true until the next screen arrives. */
  current(): () => boolean
}

export function screenClock(): ScreenClock {
  let shown = 0
  return {
    arrive: () => void shown++,
    current() {
      const mine = shown
      return () => mine === shown
    },
  }
}
