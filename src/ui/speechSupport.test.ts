import { describe, expect, it } from 'vitest'
import { deviceSpeechBroken } from './speechSupport'

describe('device speech', () => {
  it('is skipped in Firefox on macOS only', () => {
    expect(deviceSpeechBroken('Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:150.0) Gecko/20100101 Firefox/150.0')).toBe(true)
    expect(deviceSpeechBroken('Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:150.0) Gecko/20100101 Firefox/150.0')).toBe(false)
    expect(deviceSpeechBroken('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36')).toBe(false)
    expect(deviceSpeechBroken('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Safari/605.1.15')).toBe(false)
  })
})
