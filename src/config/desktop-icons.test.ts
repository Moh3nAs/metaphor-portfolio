import { describe, expect, it } from "vitest";
import {
  DESKTOP_GRID,
  DESKTOP_ICON_HEIGHT,
  DESKTOP_ICON_WIDTH,
  findNearestFreeGridCell,
  getDefaultIconCell,
  getGridCellKey,
  getGridCellPosition,
  getGridDimensions,
  getNearestGridCell,
  resolveIconGridLayout,
} from "@/config/desktop-icons";

describe("desktop icon grid", () => {
  it("computes how many grid cells fit inside a viewport", () => {
    expect(getGridDimensions(1280, 800)).toEqual({ columns: 13, rows: 9 });
    expect(getGridDimensions(320, 240)).toEqual({ columns: 3, rows: 2 });
    expect(getGridDimensions(10, 10)).toEqual({ columns: 1, rows: 1 });
  });

  it("keeps every default icon inside the viewport", () => {
    const viewport = { width: 800, height: 300 };
    const ids = Array.from({ length: 9 }, (_, index) => `icon-${index}`);
    const layout = resolveIconGridLayout(ids, {}, viewport.width, viewport.height);
    const keys = new Set<string>();
    for (const id of ids) {
      const position = layout.positions[id];
      if (!position) throw new Error(`Missing position for ${id}`);
      expect(position.x).toBeGreaterThanOrEqual(DESKTOP_GRID.startX);
      expect(position.y).toBeGreaterThanOrEqual(DESKTOP_GRID.startY);
      expect(position.x + DESKTOP_ICON_WIDTH).toBeLessThanOrEqual(viewport.width);
      expect(position.y + DESKTOP_ICON_HEIGHT).toBeLessThanOrEqual(viewport.height - DESKTOP_GRID.bottomMargin);
      const cell = layout.cells[id];
      if (!cell) throw new Error(`Missing cell for ${id}`);
      keys.add(getGridCellKey(cell));
    }
    expect(keys.size).toBe(ids.length);
  });

  it("snaps arbitrary drop points to the nearest grid cell", () => {
    const point = { x: DESKTOP_GRID.startX + 2 * DESKTOP_GRID.columnGap + 30, y: DESKTOP_GRID.startY + 3 * DESKTOP_GRID.rowGap - 20 };
    expect(getNearestGridCell(point, 1280, 800)).toEqual({ column: 2, row: 3 });
    expect(getNearestGridCell({ x: -500, y: -500 }, 1280, 800)).toEqual({ column: 0, row: 0 });
    expect(getNearestGridCell({ x: 99999, y: 99999 }, 1280, 800)).toEqual({ column: 12, row: 8 });
    expect(getGridCellPosition({ column: 2, row: 3 })).toEqual({
      x: DESKTOP_GRID.startX + 2 * DESKTOP_GRID.columnGap,
      y: DESKTOP_GRID.startY + 3 * DESKTOP_GRID.rowGap,
    });
  });

  it("finds the closest unoccupied cell and gives up only when the grid is full", () => {
    const viewport = { width: 320, height: 240 };
    expect(getGridDimensions(viewport.width, viewport.height)).toEqual({ columns: 3, rows: 2 });
    const occupied = new Set(["0:0", "1:0", "0:1"]);
    expect(findNearestFreeGridCell({ column: 0, row: 0 }, occupied, 320, 240)).toEqual({
      column: 1,
      row: 1,
    });
    const full = new Set(["0:0", "1:0", "2:0", "0:1", "1:1", "2:1"]);
    expect(findNearestFreeGridCell({ column: 0, row: 0 }, full, 320, 240)).toBeNull();
  });

  it("normalises legacy pixel positions, snaps them and resolves collisions", () => {
    const viewport = { width: 1280, height: 800 };
    const layout = resolveIconGridLayout(
      ["my-computer", "projects", "about", "experience"],
      {
        "my-computer": { x: 20, y: 20 },
        projects: { x: 24, y: 18 },
        about: { x: 430, y: 350 },
      },
      viewport.width,
      viewport.height,
    );

    expect(layout.cells["my-computer"]).toEqual({ column: 0, row: 0 });
    expect(layout.cells.projects).toEqual({ column: 1, row: 0 });
    expect(layout.cells.about).toEqual({ column: 4, row: 4 });
    expect(layout.positions.about).toEqual(getGridCellPosition({ column: 4, row: 4 }));
    expect(layout.cells.experience).toEqual({ column: 0, row: 3 });

    const keys = Object.values(layout.cells).map(getGridCellKey);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("preserves saved grid positions before placing unsaved icons in default slots", () => {
    const existing = getDefaultIconCell(1, 800);
    const layout = resolveIconGridLayout(
      ["my-computer", "projects", "about"],
      { about: getGridCellPosition(existing) },
      1280,
      800,
    );
    expect(layout.cells.about).toEqual(existing);
    expect(layout.cells.projects).toBeDefined();
    expect(layout.cells.projects).not.toEqual(existing);
    expect(layout.cells["my-computer"]).toEqual(getDefaultIconCell(0, 800));
  });
});
