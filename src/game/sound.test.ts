import { afterEach, describe, expect, it, vi } from 'vitest'
import { isMuted, playSound, setMuted } from './sound'

describe('sound', () => {
  afterEach(() => {
    localStorage.clear()
    setMuted(false)
    vi.unstubAllGlobals()
  })

  it('is unmuted by default', () => {
    expect(isMuted()).toBe(false)
  })

  it('persists the mute flag', () => {
    setMuted(true)
    expect(isMuted()).toBe(true)
    expect(localStorage.getItem('color-cascade:muted')).toBe('1')
    setMuted(false)
    expect(localStorage.getItem('color-cascade:muted')).toBe('0')
  })

  it('stays silent and never throws without Web Audio', () => {
    expect(() => playSound('clear')).not.toThrow()
    expect(() => playSound('bomb')).not.toThrow()
    expect(() => playSound('over')).not.toThrow()
  })
})
