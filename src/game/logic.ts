export const ROWS = 6
export const COLS = 6
export const COLORS = ['red', 'blue', 'green', 'yellow', 'purple'] as const

export type Color = (typeof COLORS)[number]
export type Cell = Color | null
export type Board = Cell[][]

export function createEmptyBoard(): Board {
  return Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => null),
  )
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => row.slice())
}

/** Number of filled drops in a column. */
export function columnCount(board: Board, col: number): number {
  let count = 0
  for (let r = 0; r < ROWS; r++) if (board[r][col] !== null) count++
  return count
}

/** Row where the next drop lands in a column, or -1 when the column is full. */
export function landingRow(board: Board, col: number): number {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r][col] === null) return r
  }
  return -1
}

/** Column with the most free room, preferring the leftmost on ties. */
export function nextDropColumn(board: Board): number {
  let best = 0
  let bestRow = -1
  for (let c = 0; c < COLS; c++) {
    const row = landingRow(board, c)
    if (row > bestRow) {
      bestRow = row
      best = c
    }
  }
  return best
}

function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < ROWS && col >= 0 && col < COLS
}

export function neighbors(
  row: number,
  col: number,
): Array<[number, number]> {
  const result: Array<[number, number]> = []
  const deltas: Array<[number, number]> = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ]
  for (const [dr, dc] of deltas) {
    const r = row + dr
    const c = col + dc
    if (inBounds(r, c)) result.push([r, c])
  }
  return result
}

export function findGroup(
  board: Board,
  row: number,
  col: number,
): Array<[number, number]> {
  if (!inBounds(row, col)) return []
  const color = board[row][col]
  if (color === null) return []

  const visited = new Set<string>()
  const stack: Array<[number, number]> = [[row, col]]
  const group: Array<[number, number]> = []
  visited.add(`${row}:${col}`)

  while (stack.length > 0) {
    const [r, c] = stack.pop()!
    group.push([r, c])
    for (const [nr, nc] of neighbors(r, c)) {
      const key = `${nr}:${nc}`
      if (!visited.has(key) && board[nr][nc] === color) {
        visited.add(key)
        stack.push([nr, nc])
      }
    }
  }
  return group
}

export function removeCells(
  board: Board,
  cells: Array<[number, number]>,
): Board {
  const next = cloneBoard(board)
  for (const [r, c] of cells) {
    next[r][c] = null
  }
  return next
}

/**
 * Let remaining drops fall down inside each column to close gaps.
 * Returns a new board; the input is left untouched.
 */
export function applyGravity(board: Board): { board: Board } {
  const next = createEmptyBoard()

  for (let c = 0; c < COLS; c++) {
    const column: Color[] = []
    for (let r = 0; r < ROWS; r++) {
      const cell = board[r][c]
      if (cell !== null) column.push(cell)
    }
    let writeRow = ROWS - 1
    for (let i = column.length - 1; i >= 0; i--) {
      next[writeRow][c] = column[i]
      writeRow--
    }
  }
  return { board: next }
}

/** Share of the board that is currently filled, from 0 to 1. */
export function fillRatio(board: Board): number {
  const total = ROWS * COLS
  let filled = 0
  for (const row of board) for (const cell of row) if (cell !== null) filled++
  return filled / total
}

/**
 * Collapse all connected groups of size >= 2 repeatedly (cascade combos).
 * Returns the resulting board, total cleared drops and combo depth.
 */
export function resolveCascades(board: Board): {
  board: Board
  cleared: number
  combos: number
} {
  let current = cloneBoard(board)
  let cleared = 0
  let combos = 0

  for (;;) {
    const seen = new Set<string>()
    let found: Array<[number, number]> = []

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (current[r][c] === null || seen.has(`${r}:${c}`)) continue
        const group = findGroup(current, r, c)
        for (const [gr, gc] of group) seen.add(`${gr}:${gc}`)
        if (group.length >= 2) {
          found = group
          break
        }
      }
      if (found.length > 0) break
    }

    if (found.length === 0) break

    cleared += found.length
    combos++
    current = applyGravity(removeCells(current, found)).board
  }

  return { board: current, cleared, combos }
}

export function topOutCount(board: Board): number {
  let count = 0
  for (const cell of board[0]) if (cell !== null) count++
  return count
}

export function isBoardFull(board: Board): boolean {
  return board.every((row) => row.every((cell) => cell !== null))
}

export function scoreFor(cleared: number, combo: number): number {
  return cleared * 10 * Math.max(1, combo)
}

export type TapResult = {
  board: Board
  cells: Array<[number, number]>
  cleared: number
  combos: number
  score: number
}

/** The connected group that a tap at (row, col) would clear, or [] if none. */
export function tappableGroup(
  board: Board,
  row: number,
  col: number,
): Array<[number, number]> {
  const group = findGroup(board, row, col)
  return group.length >= 2 ? group : []
}

/**
 * Resolve a tap at (row, col). Returns null when the tap is not a valid move
 * (empty cell or a lone drop). `cells` lists the initially cleared group so the
 * UI can animate their disappearance before the board settles.
 */
export function tapCell(
  board: Board,
  row: number,
  col: number,
): TapResult | null {
  const group = tappableGroup(board, row, col)
  if (group.length === 0) return null
  const afterFirst = applyGravity(removeCells(board, group)).board
  const resolved = resolveCascades(afterFirst)
  const cleared = group.length + resolved.cleared
  const combos = 1 + resolved.combos
  return {
    board: resolved.board,
    cells: group,
    cleared,
    combos,
    score: scoreFor(cleared, combos),
  }
}
