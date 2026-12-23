import { describe, expect, it } from "vitest";
import {
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  chordCell,
  createGame,
  createRandom,
  getMinesRemaining,
  getNeighborIndices,
  getSafeCellsTotal,
  revealCell,
  toggleFlag,
  type MinesweeperState,
} from "@/features/minesweeper/engine";

function firstHiddenSafe(state: MinesweeperState): number {
  const index = state.cells.findIndex(
    (cell) => !cell.hasMine && cell.state === "hidden",
  );
  if (index < 0) throw new Error("No hidden safe cell available");
  return index;
}

describe("Minesweeper engine", () => {
  it("creates boards with the configured dimensions", () => {
    for (const id of DIFFICULTY_ORDER) {
      const config = DIFFICULTIES[id];
      const state = createGame(id, 123);
      expect(state.rows).toBe(config.rows);
      expect(state.cols).toBe(config.cols);
      expect(state.mines).toBe(config.mines);
      expect(state.cells).toHaveLength(config.rows * config.cols);
      expect(state.status).toBe("idle");
      expect(state.placed).toBe(false);
      expect(getSafeCellsTotal(state)).toBe(config.rows * config.cols - config.mines);
    }
  });

  it("produces a deterministic random sequence for a given seed", () => {
    const a = createRandom(42);
    const b = createRandom(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it("computes bounded neighbours", () => {
    expect(getNeighborIndices(0, 3, 3)).toEqual([1, 3, 4]);
    expect(getNeighborIndices(4, 3, 3)).toEqual([0, 1, 2, 3, 5, 6, 7, 8]);
    expect(getNeighborIndices(8, 3, 3)).toEqual([4, 5, 7]);
  });

  it("never places a mine on the first revealed cell or its neighbours", () => {
    for (const seed of [1, 7, 99, 1234, 87654]) {
      const initial = createGame("beginner", seed);
      const clicked = 40;
      const next = revealCell(initial, clicked);
      expect(next.placed).toBe(true);
      expect(next.status).toBe("playing");
      expect(next.cells[clicked]?.state).toBe("revealed");
      for (const index of [clicked, ...getNeighborIndices(clicked, 9, 9)]) {
        expect(next.cells[index]?.hasMine).toBe(false);
      }
      const mineCount = next.cells.filter((cell) => cell.hasMine).length;
      expect(mineCount).toBe(10);
    }
  });

  it("counts adjacent mines consistently for every cell", () => {
    const placed = revealCell(createGame("beginner", 42), 0);
    for (let index = 0; index < placed.cells.length; index += 1) {
      const expected = getNeighborIndices(index, placed.rows, placed.cols).filter(
        (neighbor) => placed.cells[neighbor]?.hasMine,
      ).length;
      expect(placed.cells[index]?.adjacent).toBe(expected);
    }
  });

  it("is deterministic for the same seed and first click", () => {
    const a = revealCell(createGame("beginner", 555), 12);
    const b = revealCell(createGame("beginner", 555), 12);
    expect(a.cells).toEqual(b.cells);
    expect(a.revealedCount).toBe(b.revealedCount);
  });

  it("ignores reveals on flagged or already revealed cells and invalid indices", () => {
    const initial = createGame("beginner", 5);
    const flagged = toggleFlag(initial, 0);
    expect(revealCell(flagged, 0)).toBe(flagged);
    expect(revealCell(initial, -1)).toBe(initial);
    expect(revealCell(initial, 999)).toBe(initial);
    const revealed = revealCell(initial, 40);
    expect(revealCell(revealed, 40)).toBe(revealed);
  });

  it("toggles flags up to the mine count and never on revealed cells", () => {
    let state = createGame("beginner", 5);
    for (let index = 0; index < 10; index += 1) {
      state = toggleFlag(state, index);
    }
    expect(state.flagCount).toBe(10);
    expect(getMinesRemaining(state)).toBe(0);
    expect(toggleFlag(state, 10)).toBe(state);

    state = toggleFlag(state, 0);
    expect(state.flagCount).toBe(9);
    expect(state.cells[0]?.state).toBe("hidden");

    const revealed = revealCell(createGame("beginner", 5), 40);
    expect(toggleFlag(revealed, 40)).toBe(revealed);
  });

  it("loses when a mine is revealed and exposes every unflagged mine", () => {
    const placed = revealCell(createGame("beginner", 42), 0);
    const mineIndex = placed.cells.findIndex(
      (cell) => cell.hasMine && cell.state === "hidden",
    );
    expect(mineIndex).toBeGreaterThanOrEqual(0);
    const lost = revealCell(placed, mineIndex);
    expect(lost.status).toBe("lost");
    expect(lost.explodedIndex).toBe(mineIndex);
    for (const cell of lost.cells) {
      if (cell.hasMine) expect(cell.state).toBe("revealed");
    }
    expect(revealCell(lost, firstHiddenSafe(lost))).toBe(lost);
    expect(toggleFlag(lost, 0)).toBe(lost);
  });

  it("wins when every safe cell is revealed and auto-flags remaining mines", () => {
    let state = revealCell(createGame("beginner", 777), 40);
    expect(state.status).toBe("playing");
    let guard = 0;
    while (state.status === "playing" && guard < 100) {
      guard += 1;
      state = revealCell(state, firstHiddenSafe(state));
    }
    expect(state.status).toBe("won");
    expect(state.revealedCount).toBe(getSafeCellsTotal(state));
    for (const cell of state.cells) {
      if (cell.hasMine) expect(cell.state).toBe("flagged");
      else expect(cell.state).toBe("revealed");
    }
    expect(state.flagCount).toBe(state.mines);
  });

  describe("chording", () => {
    function tinyBoard(): MinesweeperState {
      // 2x2 board. Mine at index 1; 0 and 3 are revealed, 2 is hidden and safe.
      return {
        difficulty: "beginner",
        rows: 2,
        cols: 2,
        mines: 1,
        cells: [
          { hasMine: false, adjacent: 1, state: "revealed" },
          { hasMine: true, adjacent: 0, state: "hidden" },
          { hasMine: false, adjacent: 1, state: "hidden" },
          { hasMine: false, adjacent: 1, state: "revealed" },
        ],
        placed: true,
        status: "playing",
        revealedCount: 2,
        flagCount: 0,
        explodedIndex: null,
        seed: 1,
      };
    }

    it("does nothing unless flagged neighbours match the number", () => {
      const board = tinyBoard();
      expect(chordCell(board, 0)).toBe(board);
      expect(chordCell(board, 1)).toBe(board);
      expect(chordCell(board, 3)).toBe(board);
    });

    it("reveals remaining hidden neighbours when flags are correct", () => {
      const flagged = toggleFlag(tinyBoard(), 1);
      const result = chordCell(flagged, 0);
      expect(result.status).toBe("won");
      expect(result.cells[2]?.state).toBe("revealed");
      expect(result.flagCount).toBe(1);
    });

    it("loses when a flag was placed on a safe cell and a mine is uncovered", () => {
      const misflagged = toggleFlag(tinyBoard(), 2);
      const result = chordCell(misflagged, 0);
      expect(result.status).toBe("lost");
      expect(result.explodedIndex).toBe(1);
    });

    it("ignores chording outside the playing state", () => {
      const board: MinesweeperState = { ...tinyBoard(), status: "idle" };
      expect(chordCell(board, 0)).toBe(board);
    });
  });
});
