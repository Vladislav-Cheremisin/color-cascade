import { create } from 'zustand'
import {
  BOMB_EVERY,
  COLORS,
  COLS,
  applyGravity,
  bombColorCells,
  createEmptyBoard,
  isBoardFull,
  landingRow,
  nextDropColumn,
  removeCells,
  scoreFor,
  tapStages,
  topOutCount,
  type Board,
  type Bomb,
  type Color,
} from './logic'

export type Phase = 'ready' | 'playing' | 'over'

export const BEST_KEY = 'color-cascade:best'

function randomColor(): Color {
  return COLORS[Math.floor(Math.random() * COLORS.length)]
}

export function loadBest(): number {
  if (typeof localStorage === 'undefined') return 0
  try {
    const raw = localStorage.getItem(BEST_KEY)
    if (raw === null) return 0
    const value = Number(raw)
    return Number.isFinite(value) && value > 0 ? value : 0
  } catch {
    return 0
  }
}

export function saveBest(value: number): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(BEST_KEY, String(value))
  } catch {
    /* storage unavailable (private mode, quota) — record stays in memory */
  }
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
  cleared: number
  bomb: Bomb | null
  clearing: Array<[number, number]>
  start: () => void
  restart: () => void
  tap: (row: number, col: number) => void
  useBomb: () => void
  dropRow: () => void
}

export const useGame = create<GameState>((set, get) => ({
  board: createEmptyBoard(),
  score: 0,
  best: loadBest(),
  combo: 0,
  phase: 'ready',
  drops: 0,
  cleared: 0,
  bomb: null,
  clearing: [],

  start: () => {
    set({
      board: createEmptyBoard(),
      score: 0,
      combo: 0,
      drops: 0,
      cleared: 0,
      bomb: null,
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
    const stages = tapStages(state.board, row, col)
    if (stages === null) return

    const playStage = (index: number) => {
      const stage = stages[index]
      const pending = get()
      const score = pending.score + scoreFor(stage.cells.length, stage.multiplier)
      const best = Math.max(pending.best, score)
      if (best > pending.best) saveBest(best)

      set({ score, best, combo: stage.multiplier, clearing: stage.cells })

      window.setTimeout(() => {
        const last = index === stages.length - 1
        set({ board: stage.board, clearing: [] })
        if (!last) {
          playStage(index + 1)
          return
        }
        const settled = get()
        const cleared = settled.cleared + stage.cells.length
        const earnedBomb =
          Math.floor(cleared / BOMB_EVERY) >
          Math.floor(settled.cleared / BOMB_EVERY)
        if (earnedBomb && settled.bomb === null) {
          set({ cleared, bomb: { color: randomColor() } })
        } else {
          set({ cleared })
        }
        if (isBoardFull(settled.board) || topOutCount(settled.board) >= COLS) {
          set({ phase: 'over' })
        }
      }, CLEAR_ANIM_MS)
    }

    playStage(0)
  },

  useBomb: () => {
    const state = get()
    if (state.phase !== 'playing' || state.bomb === null) return
    if (state.clearing.length > 0) return
    const cells = bombColorCells(state.board, state.bomb.color)
    if (cells.length === 0) {
      return
    }
    const settled = applyGravity(removeCells(state.board, cells)).board
    const score = state.score + scoreFor(cells.length, 1)
    const best = Math.max(state.best, score)
    if (best > state.best) saveBest(best)
    set({
      score,
      best,
      combo: 1,
      bomb: null,
      clearing: cells,
      board: settled,
    })
    window.setTimeout(() => {
      set({ clearing: [] })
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

