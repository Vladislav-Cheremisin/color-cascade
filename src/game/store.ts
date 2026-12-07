import { create } from 'zustand'
import {
  COLORS,
  COLS,
  ROWS,
  createEmptyBoard,
  isBoardFull,
  topOutCount,
  tapCell,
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
  const next = board.map((row) => row.slice())
  for (let c = 0; c < COLS; c++) {
    for (let r = ROWS - 1; r >= 0; r--) {
      if (next[r][c] === null) {
        next[r][c] = randomColor()
        return next
      }
    }
  }
  return next
}

interface GameState {
  board: Board
  score: number
  best: number
  combo: number
  phase: Phase
  drops: number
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

  start: () => {
    set({
      board: createEmptyBoard(),
      score: 0,
      combo: 0,
      drops: 0,
      phase: 'playing',
    })
  },

  restart: () => {
    get().start()
  },

  tap: (row, col) => {
    const state = get()
    if (state.phase !== 'playing') return
    const result = tapCell(state.board, row, col)
    if (result === null) return
    const score = state.score + result.score
    const best = Math.max(state.best, score)
    if (best > state.best) saveBest(best)
    set({
      board: result.board,
      score,
      best,
      combo: result.combos,
    })
    if (isBoardFull(result.board) || topOutCount(result.board) >= COLS) {
      set({ phase: 'over' })
    }
  },

  dropRow: () => {
    const state = get()
    if (state.phase !== 'playing') return
    let board = state.board
    for (let c = 0; c < COLS; c++) {
      board = dropOne(board)
    }
    set({ board, drops: state.drops + 1 })
    if (isBoardFull(board) || topOutCount(board) >= COLS) {
      set({ phase: 'over' })
    }
  },
}))
