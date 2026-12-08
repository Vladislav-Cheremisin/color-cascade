import { beforeEach, describe, expect, it } from 'vitest'
import { COLS, ROWS } from './logic'
import { dropOne, useGame } from './store'

describe('game store', () => {
  beforeEach(() => {
    useGame.setState({
      board: Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => null)),
      score: 0,
      combo: 0,
      phase: 'ready',
      drops: 0,
    })
  })

  it('starts a fresh game', () => {
    useGame.getState().start()
    const state = useGame.getState()
    expect(state.phase).toBe('playing')
    expect(state.score).toBe(0)
  })

  it('dropOne fills exactly one empty cell', () => {
    const empty = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => null))
    const next = dropOne(empty)
    const filled = next.flat().filter((cell) => cell !== null)
    expect(filled).toHaveLength(1)
  })

  it('dropOne lands the drop on the bottom row', () => {
    const empty = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => null))
    const next = dropOne(empty)
    expect(next[ROWS - 1].some((cell) => cell !== null)).toBe(true)
  })

  it('ignores taps when not playing', () => {
    useGame.getState().tap(0, 0)
    expect(useGame.getState().score).toBe(0)
  })
})
