import { describe, expect, it } from 'vitest'
import { screenClock } from './screens'

describe('the screen clock', () => {
  it('keeps a screen current until the next one arrives', () => {
    const clock = screenClock()
    clock.arrive()
    const first = clock.current()
    expect(first()).toBe(true)
    clock.arrive()
    const second = clock.current()
    expect(first()).toBe(false)
    expect(second()).toBe(true)
  })
})
