import { create } from 'zustand'
import {
  COLORS,
  COLS,
  createEmptyBoard,
  isBoardFull,
  landingRow,
  nextDropColumn,
  tapCell,
  topOutCount,
  type Board,
  type Color,
} from './logic'

export type Phase = 'ready' | 'playing' | 'over'

const BEST_KEY = 'color-cascade:best'

function randomColor(): Color {
  return COLORS[Math.floor(Math.random() * COLORS.length)]
}

function loadBest(): number {
  if (typeof localStorage === 'undefined') return 0
  const value = Number(localStorage.getItem(BEST_KEY))
  return Number.isFinite(value) ? value : 0
}

function saveBest(value: number): void {
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(BEST_KEY, String(value))
}

export function dropOne(board: Board): Board {
  const col = nextDropColumn(board)
  const row = landingRow(board, col)
  if (row < 0) return board
  const next = board.map((line) => line.slice())
  next[row][col] = randomColor()
  return next
}

/** How long cleared drops stay on screen to play their pop animation (ms). */
export const CLEAR_ANIM_MS = 220

interface GameState {
  board: Board
  score: number
  best: number
  combo: number
  phase: Phase
  drops: number
  clearing: Array<[number, number]>
  start: () => void
  restart: () => void
  tap: (row: number, col: number) => void
  dropRow: () => void
}

export const useGame = create<GameState>((set, get) => ({
  board: createEmptyBoard(),
  score: 0,
  best: loadBest(),
  combo: 0,
  phase: 'ready',
  drops: 0,
  clearing: [],

  start: () => {
    set({
      board: createEmptyBoard(),
      score: 0,
      combo: 0,
      drops: 0,
      phase: 'playing',
      clearing: [],
    })
  },

  restart: () => {
    get().start()
  },

  tap: (row, col) => {
    const state = get()
    if (state.phase !== 'playing' || state.clearing.length > 0) return
    const result = tapCell(state.board, row, col)
    if (result === null) return
    const score = state.score + result.score
    const best = Math.max(state.best, score)
    if (best > state.best) saveBest(best)
    const over =
      isBoardFull(result.board) || topOutCount(result.board) >= COLS

    set({
      score,
      best,
      combo: result.combos,
      clearing: result.cells,
    })

    window.setTimeout(() => {
      const pending = useGame.getState()
      if (pending.clearing.length === 0) return
      set({ board: result.board, clearing: [] })
      if (over) set({ phase: 'over' })
    }, CLEAR_ANIM_MS)
  },

  dropRow: () => {
    const state = get()
    if (state.phase !== 'playing') return
    const board = dropOne(state.board)
    if (board === state.board) {
      set({ phase: 'over' })
      return
    }
    set({ board, drops: state.drops + 1 })
    if (isBoardFull(board) || topOutCount(board) >= COLS) {
      set({ phase: 'over' })
    }
  },
}))

