import { describe, expect, it } from 'vitest'
import {
  COLS,
  ROWS,
  applyGravity,
  createEmptyBoard,
  fillRatio,
  findGroup,
  isBoardFull,
  removeCells,
  scoreFor,
  tapCell,
  type Board,
  type Cell,
} from './logic'

function boardFrom(rows: string[]): Board {
  const map: Record<string, Cell> = {
    '.': null,
    r: 'red',
    b: 'blue',
    g: 'green',
    y: 'yellow',
    p: 'purple',
  }
  const board = createEmptyBoard()
  rows.forEach((line, r) => {
    line.split('').forEach((ch, c) => {
      board[r][c] = map[ch] ?? null
    })
  })
  return board
}

describe('board basics', () => {
  it('creates an empty board of the expected size', () => {
    const board = createEmptyBoard()
    expect(board).toHaveLength(ROWS)
    expect(board[0]).toHaveLength(COLS)
    expect(isBoardFull(board)).toBe(false)
  })

  it('finds a connected group of the same color', () => {
    const board = boardFrom([
      'rrb...',
      'r.b...',
      '..b...',
      '......',
      '......',
      '......',
      '......',
      '......',
    ])
    const group = findGroup(board, 0, 0)
    expect(group).toHaveLength(3)
  })

  it('returns empty group for empty cells', () => {
    const board = createEmptyBoard()
    expect(findGroup(board, 0, 0)).toEqual([])
  })

  it('removes cells leaving nulls', () => {
    const board = boardFrom(['rr....', '......', '......', '......', '......', '......', '......', '......'])
    const next = removeCells(board, [
      [0, 0],
      [0, 1],
    ])
    expect(next[0][0]).toBeNull()
    expect(next[0][1]).toBeNull()
  })
})

describe('gravity', () => {
  it('drops remaining drops to the bottom', () => {
    const board = boardFrom([
      'r.....',
      '......',
      'b.....',
      '......',
      '......',
      '......',
      '......',
      '......',
    ])
    const { board: next } = applyGravity(board)
    expect(next[ROWS - 1][0]).toBe('blue')
    expect(next[ROWS - 2][0]).toBe('red')
  })
})

describe('tapCell', () => {
  it('ignores lonely drops', () => {
    const board = boardFrom(['r.....', '......', '......', '......', '......', '......', '......', '......'])
    expect(tapCell(board, 0, 0)).toBeNull()
  })

  it('clears a group and scores points', () => {
    const board = boardFrom([
      '......',
      '......',
      '......',
      '......',
      '......',
      '......',
      'rr....',
      'rr....',
    ])
    const result = tapCell(board, 7, 0)
    expect(result).not.toBeNull()
    expect(result!.cleared).toBe(4)
    expect(result!.score).toBeGreaterThan(0)
    expect(result!.board[7][0]).toBeNull()
  })

  it('cascades neighbours into a bigger combo', () => {
    const board = boardFrom([
      '......',
      '......',
      '......',
      '......',
      'b.....',
      'b.....',
      'rr....',
      'rr....',
    ])
    const result = tapCell(board, 7, 0)
    expect(result).not.toBeNull()
    expect(result!.cleared).toBe(6)
    expect(result!.combos).toBe(2)
  })
})

describe('fill ratio', () => {
  it('is 0 for an empty board and 1 for a full one', () => {
    expect(fillRatio(createEmptyBoard())).toBe(0)
    const full = createEmptyBoard().map((row) => row.map(() => 'red' as Cell))
    expect(fillRatio(full)).toBe(1)
  })
})

describe('scoring', () => {
  it('rewards combos with a multiplier', () => {
    expect(scoreFor(4, 1)).toBe(40)
    expect(scoreFor(4, 2)).toBe(80)
  })
})
