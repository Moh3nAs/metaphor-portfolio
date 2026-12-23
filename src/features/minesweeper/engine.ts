export type DifficultyId = "beginner" | "intermediate" | "expert";

export interface Difficulty {
  id: DifficultyId;
  name: string;
  rows: number;
  cols: number;
  mines: number;
}

export const DIFFICULTIES: Record<DifficultyId, Difficulty> = {
  beginner: { id: "beginner", name: "Beginner", rows: 9, cols: 9, mines: 10 },
  intermediate: { id: "intermediate", name: "Intermediate", rows: 16, cols: 16, mines: 40 },
  expert: { id: "expert", name: "Expert", rows: 16, cols: 30, mines: 99 },
};

export const DIFFICULTY_ORDER: readonly DifficultyId[] = ["beginner", "intermediate", "expert"];

export type CellState = "hidden" | "revealed" | "flagged";
export type GameStatus = "idle" | "playing" | "won" | "lost";

export interface MinesweeperCell {
  hasMine: boolean;
  /** Number of mines in the eight neighbouring cells (0–8). */
  adjacent: number;
  state: CellState;
}

export interface MinesweeperState {
  difficulty: DifficultyId;
  rows: number;
  cols: number;
  mines: number;
  /** Row-major grid: index = row * cols + column. */
  cells: MinesweeperCell[];
  /** Mines are only placed after the first reveal, guaranteeing a safe opening. */
  placed: boolean;
  status: GameStatus;
  revealedCount: number;
  flagCount: number;
  explodedIndex: number | null;
  /** Seed for deterministic board generation (used by tests). */
  seed: number;
}

const UINT32_MAX = 0xffffffff;

/** Small deterministic PRNG (Mulberry32) so boards can be replayed in tests. */
export function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getNeighborIndices(index: number, rows: number, cols: number): number[] {
  const row = Math.floor(index / cols);
  const col = index % cols;
  const neighbors: number[] = [];
  for (let rowOffset = -1; rowOffset <= 1; rowOffset += 1) {
    for (let colOffset = -1; colOffset <= 1; colOffset += 1) {
      if (rowOffset === 0 && colOffset === 0) continue;
      const nextRow = row + rowOffset;
      const nextCol = col + colOffset;
      if (nextRow < 0 || nextRow >= rows || nextCol < 0 || nextCol >= cols) continue;
      neighbors.push(nextRow * cols + nextCol);
    }
  }
  return neighbors;
}

function createEmptyCells(rows: number, cols: number): MinesweeperCell[] {
  return Array.from({ length: rows * cols }, () => ({
    hasMine: false,
    adjacent: 0,
    state: "hidden" as const,
  }));
}

/** Creates a fresh, unplayed board. Mines are placed lazily on the first reveal. */
export function createGame(
  difficulty: DifficultyId,
  seed: number = Math.floor(Math.random() * UINT32_MAX),
): MinesweeperState {
  const config = DIFFICULTIES[difficulty];
  return {
    difficulty,
    rows: config.rows,
    cols: config.cols,
    mines: config.mines,
    cells: createEmptyCells(config.rows, config.cols),
    placed: false,
    status: "idle",
    revealedCount: 0,
    flagCount: 0,
    explodedIndex: null,
    seed: seed >>> 0,
  };
}

function placeMines(state: MinesweeperState, safeIndex: number): MinesweeperState {
  const { rows, cols, mines, seed } = state;
  const random = createRandom(seed);
  const total = rows * cols;

  // First-click safety: the clicked cell and all of its neighbours are mine-free,
  // so the opening move always reveals an area (and never loses immediately).
  let safe = new Set<number>(getNeighborIndices(safeIndex, rows, cols));
  safe.add(safeIndex);
  if (total - safe.size < mines) {
    safe = new Set<number>([safeIndex]);
  }

  const candidates: number[] = [];
  for (let index = 0; index < total; index += 1) {
    if (!safe.has(index)) candidates.push(index);
  }
  // Fisher–Yates partial shuffle to choose `mines` distinct candidate indices.
  for (let i = 0; i < mines; i += 1) {
    const j = i + Math.floor(random() * (candidates.length - i));
    const a = candidates[i];
    const b = candidates[j];
    if (a === undefined || b === undefined) break;
    candidates[i] = b;
    candidates[j] = a;
  }

  const cells = state.cells.map((cell) => ({ ...cell }));
  for (let i = 0; i < mines; i += 1) {
    const mineIndex = candidates[i];
    if (mineIndex === undefined) break;
    const cell = cells[mineIndex];
    if (cell) cell.hasMine = true;
  }
  for (let index = 0; index < total; index += 1) {
    const cell = cells[index];
    if (!cell) continue;
    cell.adjacent = getNeighborIndices(index, rows, cols).filter(
      (neighbor) => cells[neighbor]?.hasMine === true,
    ).length;
  }

  return { ...state, cells, placed: true, status: "playing" };
}

/** Counts mines and flags. Returns the final state after any win/loss conditions. */
function settle(
  base: MinesweeperState,
  cells: MinesweeperCell[],
  revealedCount: number,
  flagCount: number,
  explodedIndex: number | null,
): MinesweeperState {
  const totalSafe = base.rows * base.cols - base.mines;
  if (explodedIndex !== null) {
    // Reveal every unflagged mine so the player can see where they were.
    return {
      ...base,
      cells: cells.map((cell) =>
        cell.hasMine && cell.state !== "flagged" ? { ...cell, state: "revealed" } : cell,
      ),
      revealedCount,
      flagCount,
      explodedIndex,
      status: "lost",
    };
  }
  if (revealedCount >= totalSafe) {
    // Auto-flag the remaining mines on victory.
    return {
      ...base,
      cells: cells.map((cell) =>
        cell.hasMine && cell.state !== "flagged" ? { ...cell, state: "flagged" } : cell,
      ),
      revealedCount,
      flagCount: base.mines,
      explodedIndex: null,
      status: "won",
    };
  }
  return { ...base, cells, revealedCount, flagCount, explodedIndex: null, status: "playing" };
}

/** Flood-fills hidden cells starting from safe indices. */
function revealSafeCells(
  base: MinesweeperState,
  startIndices: readonly number[],
  flagCount: number,
): MinesweeperState {
  const cells = base.cells.map((cell) => ({ ...cell }));
  let revealedCount = base.revealedCount;
  const queue = [...startIndices];

  while (queue.length > 0) {
    const index = queue.pop();
    if (index === undefined) break;
    const cell = cells[index];
    if (!cell || cell.state !== "hidden" || cell.hasMine) continue;
    cell.state = "revealed";
    revealedCount += 1;
    if (cell.adjacent === 0) {
      for (const neighbor of getNeighborIndices(index, base.rows, base.cols)) {
        const neighborCell = cells[neighbor];
        if (neighborCell && neighborCell.state === "hidden") queue.push(neighbor);
      }
    }
  }

  return settle(base, cells, revealedCount, flagCount, null);
}

/**
 * Reveals a cell. The first reveal places the mines away from the clicked cell
 * and its neighbours. Flagged and already-revealed cells are left untouched.
 */
export function revealCell(state: MinesweeperState, index: number): MinesweeperState {
  if (state.status === "won" || state.status === "lost") return state;
  if (index < 0 || index >= state.cells.length) return state;
  const original = state.cells[index];
  if (!original || original.state !== "hidden") return state;

  const working = state.placed ? state : placeMines(state, index);
  const cell = working.cells[index];
  if (!cell) return state;

  if (cell.hasMine) {
    const cells = working.cells.map((entry) => ({ ...entry }));
    return settle(working, cells, working.revealedCount, working.flagCount, index);
  }

  return revealSafeCells(working, [index], working.flagCount);
}

/** Toggles a flag on a hidden cell. Flags are capped at the board's mine count. */
export function toggleFlag(state: MinesweeperState, index: number): MinesweeperState {
  if (state.status === "won" || state.status === "lost") return state;
  if (index < 0 || index >= state.cells.length) return state;
  const cell = state.cells[index];
  if (!cell || cell.state === "revealed") return state;

  if (cell.state === "flagged") {
    const cells = state.cells.map((entry, entryIndex) =>
      entryIndex === index ? { ...entry, state: "hidden" as const } : entry,
    );
    return { ...state, cells, flagCount: Math.max(0, state.flagCount - 1) };
  }
  if (state.flagCount >= state.mines) return state;
  const cells = state.cells.map((entry, entryIndex) =>
    entryIndex === index ? { ...entry, state: "flagged" as const } : entry,
  );
  return { ...state, cells, flagCount: state.flagCount + 1 };
}

/**
 * Chords a revealed number: if the number of neighbouring flags equals the
 * cell's number, every other hidden neighbour is revealed. A misplaced flag
 * can therefore lose the game — exactly like the classic rules.
 */
export function chordCell(state: MinesweeperState, index: number): MinesweeperState {
  if (state.status !== "playing") return state;
  const cell = state.cells[index];
  if (!cell || cell.state !== "revealed" || cell.adjacent === 0) return state;

  const neighbors = getNeighborIndices(index, state.rows, state.cols);
  const flagged = neighbors.filter((neighbor) => state.cells[neighbor]?.state === "flagged");
  if (flagged.length !== cell.adjacent) return state;

  const hidden = neighbors.filter((neighbor) => state.cells[neighbor]?.state === "hidden");
  if (hidden.length === 0) return state;

  const exploded = hidden.find((neighbor) => state.cells[neighbor]?.hasMine === true);
  if (exploded !== undefined) {
    const cells = state.cells.map((entry) => ({ ...entry }));
    return settle(state, cells, state.revealedCount, state.flagCount, exploded);
  }
  return revealSafeCells(state, hidden, state.flagCount);
}

/** Mines remaining according to the flags placed (may be negative in theory). */
export function getMinesRemaining(state: MinesweeperState): number {
  return state.mines - state.flagCount;
}

/** Counts of safe cells revealed, useful for tests and UI progress. */
export function getSafeCellsTotal(state: MinesweeperState): number {
  return state.rows * state.cols - state.mines;
}
