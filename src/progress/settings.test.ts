import { describe, expect, it } from 'vitest'
import { defaultSettings, parseSettings } from './settings'

describe('settings', () => {
  it('reads what is valid and defaults the rest', () => {
    expect(parseSettings(null)).toEqual(defaultSettings())
    expect(parseSettings('nope')).toEqual(defaultSettings())
    expect(parseSettings('{"sounds":false,"voice":"no"}')).toEqual({ sounds: false, voice: true })
    expect(parseSettings(JSON.stringify({ sounds: true, voice: false }))).toEqual({ sounds: true, voice: false })
  })
})
