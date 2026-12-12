import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BOMB_EVERY, COLS, ROWS } from './logic'
import { BEST_KEY, dropOne, loadBest, saveBest, useGame } from './store'

describe('game store', () => {
  beforeEach(() => {
    useGame.setState({
      board: Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => null)),
      score: 0,
      combo: 0,
      phase: 'ready',
      drops: 0,
      cleared: 0,
      bomb: null,
      clearing: [],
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

  it('pauses only while playing and resumes only when paused', () => {
    useGame.getState().pause()
    expect(useGame.getState().phase).toBe('ready')
    useGame.setState({ phase: 'playing' })
    useGame.getState().pause()
    expect(useGame.getState().phase).toBe('paused')
    useGame.getState().start()
    expect(useGame.getState().phase).toBe('playing')
  })

  it('toggleMute flips and persists the mute flag', () => {
    const before = useGame.getState().muted
    useGame.getState().toggleMute()
    expect(useGame.getState().muted).toBe(!before)
    useGame.getState().toggleMute()
    expect(useGame.getState().muted).toBe(before)
  })

  it('ignores taps when not playing', () => {
    useGame.getState().tap(0, 0)
    expect(useGame.getState().score).toBe(0)
  })
})

describe('tap clearing animation', () => {
  beforeEach(() => {
    useGame.setState({
      board: [
        ['red', 'red', null, null, null, null],
        [null, null, null, null, null, null],
        [null, null, null, null, null, null],
        [null, null, null, null, null, null],
        [null, null, null, null, null, null],
        [null, null, null, null, null, null],
      ],
      score: 0,
      combo: 0,
      phase: 'playing',
      drops: 0,
      cleared: 0,
      bomb: null,
      clearing: [],
    })
  })

  it('exposes the tapped group for the pop animation', () => {
    useGame.getState().tap(0, 0)
    const clearing = useGame.getState().clearing
    expect(clearing).toHaveLength(2)
    expect(clearing).toContainEqual([0, 0])
    expect(clearing).toContainEqual([0, 1])
  })

  it('ignores taps while a clear animation is running', () => {
    useGame.getState().tap(0, 0)
    const score = useGame.getState().score
    useGame.getState().tap(0, 1)
    expect(useGame.getState().score).toBe(score)
  })
})

describe('overflow loss', () => {
  beforeEach(() => {
    useGame.setState({
      board: Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => null)),
      score: 0,
      combo: 0,
      phase: 'playing',
      drops: 0,
      cleared: 0,
      bomb: null,
      clearing: [],
    })
    vi.spyOn(Math, 'random').mockReturnValue(0)
  })

  it('drops until the board fills and then ends the game', () => {
    for (let i = 0; i < ROWS * COLS; i++) {
      if (useGame.getState().phase !== 'playing') break
      useGame.getState().dropRow()
    }
    expect(useGame.getState().phase).toBe('over')
    expect(useGame.getState().drops).toBe(ROWS * COLS)
  })
})

describe('local best record', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('returns 0 when nothing is stored', () => {
    expect(loadBest()).toBe(0)
  })

  it('persists and reads back a record', () => {
    saveBest(120)
    expect(localStorage.getItem(BEST_KEY)).toBe('120')
    expect(loadBest()).toBe(120)
  })

  it('ignores a corrupted stored value', () => {
    localStorage.setItem(BEST_KEY, 'not-a-number')
    expect(loadBest()).toBe(0)
  })

  it('survives storage write failures', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded')
    })
    expect(() => saveBest(50)).not.toThrow()
    spy.mockRestore()
  })
})


describe('bomb mechanic', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    useGame.setState({
      board: [
        ['red', 'red', null, null, null, null],
        ['blue', null, null, null, null, null],
        [null, null, 'blue', null, null, null],
        [null, null, null, null, null, null],
        [null, null, null, null, null, null],
        [null, null, null, null, null, null],
      ],
      score: 0,
      combo: 0,
      phase: 'playing',
      drops: 0,
      cleared: BOMB_EVERY - 2,
      bomb: null,
      clearing: [],
    })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('awards a bomb once enough drops are cleared', () => {
    useGame.getState().tap(0, 0)
    vi.advanceTimersByTime(1000)
    expect(useGame.getState().bomb).not.toBeNull()
  })

  it('does not award a bomb before the threshold', () => {
    useGame.setState({ cleared: 0 })
    useGame.getState().tap(0, 0)
    vi.advanceTimersByTime(1000)
    expect(useGame.getState().bomb).toBeNull()
  })

  it('removes all drops of the bomb color and consumes the bomb', () => {
    useGame.setState({ bomb: { color: 'blue' } })
    const before = useGame.getState().score
    useGame.getState().useBomb()
    const state = useGame.getState()
    expect(state.score).toBeGreaterThan(before)
    expect(state.bomb).toBeNull()
    expect(state.board.flat().includes('blue')).toBe(false)
    expect(state.board[5][0]).toBe('red')
  })

  it('ignores useBomb while no bomb is available', () => {
    const before = useGame.getState().board
    useGame.getState().useBomb()
    expect(useGame.getState().board).toBe(before)
  })
})
