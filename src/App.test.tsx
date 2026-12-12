import { act, render, screen, fireEvent } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import App from './App'
import { COLS, ROWS } from './game/logic'
import { useGame } from './game/store'

describe('App', () => {
  beforeEach(() => {
    useGame.setState({
      board: Array.from({ length: ROWS }, () =>
        Array.from({ length: COLS }, () => null),
      ),
      score: 0,
      combo: 0,
      phase: 'ready',
      drops: 0,
      cleared: 0,
      bomb: null,
      clearing: [],
    })
  })

  it('shows the start screen and enters play', () => {
    render(<App />)
    expect(screen.getByTestId('start-screen')).toBeTruthy()
    fireEvent.click(screen.getByText('Играть'))
    expect(screen.queryByTestId('start-screen')).toBeNull()
    expect(useGame.getState().phase).toBe('playing')
  })

  it('renders the board with the right number of cells', () => {
    render(<App />)
    const board = screen.getByTestId('board')
    expect(board.children).toHaveLength(ROWS * COLS)
  })

  it('shows the game over screen when phase is over', () => {
    useGame.setState({ phase: 'over', score: 42 })
    render(<App />)
    const over = screen.getByTestId('over-screen')
    expect(over).toBeTruthy()
    expect(over.textContent).toContain('42')
  })

  it('shows the cascade multiplier while playing a combo', () => {
    useGame.setState({ phase: 'playing', combo: 3 })
    render(<App />)
    const combo = screen.getByTestId('combo')
    expect(combo.textContent).toContain('x3')
  })

  it('reflects board fill in the stok bar', () => {
    const empty = useGame.getState().board
    render(<App />)
    expect(screen.getByTestId('stok').getAttribute('aria-valuenow')).toBe('0')
    act(() => {
      useGame.setState({ board: empty.map((row) => row.map(() => 'red')) })
    })
    expect(screen.getByTestId('stok').getAttribute('aria-valuenow')).toBe('100')
  })

  it('shows the bomb button only when a bomb is available', () => {
    useGame.setState({ phase: 'playing', bomb: { color: 'red' } })
    render(<App />)
    expect(screen.getByTestId('bomb')).toBeTruthy()
  })

  it('hides the bomb button when no bomb is available', () => {
    useGame.setState({ phase: 'playing', bomb: null })
    render(<App />)
    expect(screen.queryByTestId('bomb')).toBeNull()
  })

  it('pauses and resumes from the pause overlay', () => {
    useGame.setState({ phase: 'playing' })
    render(<App />)
    fireEvent.click(screen.getByTestId('pause'))
    expect(useGame.getState().phase).toBe('paused')
    const screenEl = screen.getByTestId('pause-screen')
    expect(screenEl.textContent).toContain('Пауза')
    fireEvent.click(screen.getByText('Продолжить'))
    expect(useGame.getState().phase).toBe('playing')
  })

  it('restarts the game from the pause overlay', () => {
    useGame.setState({ phase: 'paused', score: 99 })
    render(<App />)
    fireEvent.click(screen.getByText('Заново'))
    expect(useGame.getState().phase).toBe('playing')
    expect(useGame.getState().score).toBe(0)
  })

  it('toggles mute from the hud button', () => {
    render(<App />)
    const mute = screen.getByTestId('mute')
    const before = useGame.getState().muted
    fireEvent.click(mute)
    expect(useGame.getState().muted).toBe(!before)
    expect(mute.getAttribute('aria-pressed')).toBe(String(!before))
  })

  it('marks the stok bar as danger when the board is nearly full', () => {
    render(<App />)
    act(() => {
      useGame.setState({
        board: useGame
          .getState()
          .board.map((row, r) => row.map((_, c) => (r === ROWS - 1 && c === 0 ? null : 'red'))),
      })
    })
    expect(screen.getByTestId('stok').className).toContain('danger')
  })
})
