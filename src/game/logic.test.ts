import { describe, expect, it } from 'vitest'
import {
  BOMB_EVERY,
  COLS,
  ROWS,
  applyGravity,
  bombColorCells,
  createEmptyBoard,
  fillRatio,
  findGroup,
  isBoardFull,
  landingRow,
  nextDropColumn,
  removeCells,
  scoreFor,
  tapCell,
  tapStages,
  tappableGroup,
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
  rows.slice(0, ROWS).forEach((line, r) => {
    line.split('').slice(0, COLS).forEach((ch, c) => {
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
      'rr....',
      'rr....',
    ])
    const result = tapCell(board, 5, 0)
    expect(result).not.toBeNull()
    expect(result!.cleared).toBe(4)
    expect(result!.score).toBeGreaterThan(0)
    expect(result!.board[5][0]).toBeNull()
  })

  it('reports the tapped group cells for the pop animation', () => {
    const board = boardFrom([
      '......',
      '......',
      '......',
      '......',
      'rr....',
      'rr....',
    ])
    const group = tappableGroup(board, 5, 0)
    expect(group).toHaveLength(4)
    expect(group).toContainEqual([5, 0])
    expect(group).toContainEqual([4, 1])
    expect(tappableGroup(board, 0, 5)).toEqual([])
  })

  it('cascades neighbours into a bigger combo', () => {
    const board = boardFrom([
      '......',
      '......',
      'b.....',
      'b.....',
      'rr....',
      'rr....',
    ])
    const result = tapCell(board, 5, 0)
    expect(result).not.toBeNull()
    expect(result!.cleared).toBe(6)
    expect(result!.combos).toBe(2)
  })
})

describe('cascade stages', () => {
  it('returns null when the tap clears nothing', () => {
    const board = boardFrom(['r.....', '......', '......', '......', '......', '......'])
    expect(tapStages(board, 0, 0)).toBeNull()
  })

  it('splits a cascade into per-stage groups with growing multipliers', () => {
    const board = boardFrom([
      '......',
      '......',
      'b.....',
      'b.....',
      'rr....',
      'rr....',
    ])
    const stages = tapStages(board, 5, 0)
    expect(stages).not.toBeNull()
    expect(stages!).toHaveLength(2)
    expect(stages![0].multiplier).toBe(1)
    expect(stages![0].cells).toHaveLength(4)
    expect(stages![1].multiplier).toBe(2)
    expect(stages![1].cells).toHaveLength(2)
    expect(stages![1].board.flat().every((cell) => cell === null)).toBe(true)
  })

  it('applies the multiplier to each cascade stage in the score', () => {
    const board = boardFrom([
      '......',
      '......',
      'b.....',
      'b.....',
      'rr....',
      'rr....',
    ])
    const result = tapCell(board, 5, 0)
    expect(result!.score).toBe(scoreFor(4, 1) + scoreFor(2, 2))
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

describe('falling drops', () => {
  it('lands the next drop on the bottom row of an empty column', () => {
    const board = createEmptyBoard()
    expect(landingRow(board, 0)).toBe(ROWS - 1)
  })

  it('stacks the next drop on top of existing ones', () => {
    const board = boardFrom([
      '......',
      '......',
      '......',
      '......',
      '......',
      'r.....',
    ])
    expect(landingRow(board, 0)).toBe(ROWS - 2)
  })

  it('reports -1 for a full column', () => {
    const board = createEmptyBoard().map((row) =>
      row.map((_, c) => (c === 0 ? 'red' : null)),
    )
    expect(landingRow(board as Board, 0)).toBe(-1)
  })

  it('picks the column with the most free room', () => {
    const board = boardFrom([
      '......',
      '......',
      '......',
      '......',
      'r.....',
      'r.....',
    ])
    expect(nextDropColumn(board)).not.toBe(0)
  })
})


describe('bomb', () => {
  it('exposes how many clears are needed to earn a bomb', () => {
    expect(BOMB_EVERY).toBeGreaterThan(0)
  })

  it('collects every drop of the chosen color across the board', () => {
    const board = boardFrom([
      'r..b..',
      '.r....',
      '....r.',
      '......',
      '......',
      '......',
    ])
    const cells = bombColorCells(board, 'red')
    expect(cells).toHaveLength(3)
    expect(cells).toContainEqual([0, 0])
    expect(cells).toContainEqual([1, 1])
    expect(cells).toContainEqual([2, 4])
  })

  it('returns empty when the color is absent', () => {
    const board = boardFrom(['......', '......', '......', '......', '......', '......'])
    expect(bombColorCells(board, 'green')).toEqual([])
  })
})
