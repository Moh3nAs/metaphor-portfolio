import type { EasterEggId } from "@/content/easter-eggs/registry";
import type { AppId, PixelIconName } from "@/types/app";

export interface DesktopIconDefinition {
  id: string;
  appId: AppId;
  route: string;
  label: string;
  icon: PixelIconName;
  /** System icons cannot be renamed or removed from the desktop. */
  system: boolean;
  renamable: boolean;
  requiresEgg: EasterEggId | null;
}

export const desktopIcons: DesktopIconDefinition[] = [
  {
    id: "my-computer",
    appId: "my-computer",
    route: "/my-computer",
    label: "My Computer",
    icon: "my-computer",
    system: true,
    renamable: false,
    requiresEgg: null,
  },
  {
    id: "projects",
    appId: "projects",
    route: "/projects",
    label: "Projects",
    icon: "projects",
    system: false,
    renamable: true,
    requiresEgg: null,
  },
  {
    id: "about",
    appId: "about",
    route: "/about",
    label: "About Me",
    icon: "about",
    system: false,
    renamable: true,
    requiresEgg: null,
  },
  {
    id: "experience",
    appId: "experience",
    route: "/experience",
    label: "Experience",
    icon: "experience",
    system: false,
    renamable: true,
    requiresEgg: null,
  },
  {
    id: "skills",
    appId: "skills",
    route: "/skills",
    label: "Skills",
    icon: "skills",
    system: false,
    renamable: true,
    requiresEgg: null,
  },
  {
    id: "resume",
    appId: "resume",
    route: "/resume",
    label: "Resume",
    icon: "resume",
    system: false,
    renamable: true,
    requiresEgg: null,
  },
  {
    id: "contact",
    appId: "contact",
    route: "/contact",
    label: "Contact",
    icon: "contact",
    system: false,
    renamable: true,
    requiresEgg: null,
  },
  {
    id: "notepad",
    appId: "notepad",
    route: "/notepad",
    label: "Notepad",
    icon: "notepad",
    system: false,
    renamable: true,
    requiresEgg: null,
  },
  {
    id: "paint",
    appId: "paint",
    route: "/paint",
    label: "Paint",
    icon: "paint",
    system: false,
    renamable: true,
    requiresEgg: null,
  },
  {
    id: "minesweeper",
    appId: "minesweeper",
    route: "/games/minesweeper",
    label: "Minesweeper",
    icon: "minesweeper",
    system: false,
    renamable: true,
    requiresEgg: null,
  },
  {
    id: "recycle-bin",
    appId: "recycle-bin",
    route: "/recycle-bin",
    label: "Recycle Bin",
    icon: "recycle-bin",
    system: true,
    renamable: false,
    requiresEgg: null,
  },
  {
    id: "secret",
    appId: "secret",
    route: "/secret",
    label: "Secret",
    icon: "secret",
    system: false,
    renamable: true,
    requiresEgg: "konami",
  },
];

export const DESKTOP_GRID = {
  startX: 14,
  startY: 12,
  columnGap: 98,
  rowGap: 84,
  topPadding: 12,
  bottomMargin: 12,
} as const;

export const DESKTOP_ICON_WIDTH = 90;
export const DESKTOP_ICON_HEIGHT = 86;

export interface IconPoint {
  x: number;
  y: number;
}

export interface GridCell {
  column: number;
  row: number;
}

export interface GridDimensions {
  columns: number;
  rows: number;
}

export interface ResolvedIconLayout {
  positions: Record<string, IconPoint>;
  cells: Record<string, GridCell>;
  cellOwners: Record<string, string>;
}

function clampInt(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function getGridColumnCount(viewportWidth: number): number {
  const usableWidth = Math.max(1, viewportWidth) - DESKTOP_GRID.startX;
  return Math.max(1, Math.floor((usableWidth - DESKTOP_ICON_WIDTH) / DESKTOP_GRID.columnGap) + 1);
}

function getGridRowCount(viewportHeight: number): number {
  const usableHeight = Math.max(1, viewportHeight) - DESKTOP_GRID.startY - DESKTOP_GRID.bottomMargin;
  return Math.max(1, Math.floor((usableHeight - DESKTOP_ICON_HEIGHT) / DESKTOP_GRID.rowGap) + 1);
}

export function getGridDimensions(
  viewportWidth: number,
  viewportHeight: number,
): GridDimensions {
  return {
    columns: getGridColumnCount(viewportWidth),
    rows: getGridRowCount(viewportHeight),
  };
}

export function getGridCellKey(cell: GridCell): string {
  return `${cell.column}:${cell.row}`;
}

export function getDefaultIconCell(index: number, viewportHeight: number): GridCell {
  const rowsPerColumn = getGridRowCount(viewportHeight);
  const safeIndex = Math.max(0, Math.floor(index));
  return {
    column: Math.floor(safeIndex / rowsPerColumn),
    row: safeIndex % rowsPerColumn,
  };
}

export function getGridCellPosition(cell: GridCell): IconPoint {
  return {
    x: DESKTOP_GRID.startX + cell.column * DESKTOP_GRID.columnGap,
    y: DESKTOP_GRID.startY + cell.row * DESKTOP_GRID.rowGap,
  };
}

export function getDefaultIconPosition(index: number, viewportHeight: number): IconPoint {
  return getGridCellPosition(getDefaultIconCell(index, viewportHeight));
}

export function clampIconPosition(
  position: IconPoint,
  viewportWidth: number,
  viewportHeight: number,
): IconPoint {
  return {
    x: Math.min(
      Math.max(2, Math.round(position.x)),
      Math.max(2, Math.round(viewportWidth) - DESKTOP_ICON_WIDTH),
    ),
    y: Math.min(
      Math.max(2, Math.round(position.y)),
      Math.max(2, Math.round(viewportHeight) - DESKTOP_ICON_HEIGHT),
    ),
  };
}

export function getNearestGridCell(
  point: IconPoint,
  viewportWidth: number,
  viewportHeight: number,
): GridCell {
  const { columns, rows } = getGridDimensions(viewportWidth, viewportHeight);
  return {
    column: clampInt(
      Math.round((point.x - DESKTOP_GRID.startX) / DESKTOP_GRID.columnGap),
      0,
      columns - 1,
    ),
    row: clampInt(
      Math.round((point.y - DESKTOP_GRID.startY) / DESKTOP_GRID.rowGap),
      0,
      rows - 1,
    ),
  };
}

export function findNearestFreeGridCell(
  desired: GridCell,
  occupiedCellKeys: ReadonlySet<string>,
  viewportWidth: number,
  viewportHeight: number,
): GridCell | null {
  const dimensions = getGridDimensions(viewportWidth, viewportHeight);
  const origin: GridCell = {
    column: clampInt(desired.column, 0, dimensions.columns - 1),
    row: clampInt(desired.row, 0, dimensions.rows - 1),
  };
  let best: { cell: GridCell; distance: number; manhattan: number } | null = null;

  for (let row = 0; row < dimensions.rows; row += 1) {
    for (let column = 0; column < dimensions.columns; column += 1) {
      const cell: GridCell = { column, row };
      if (occupiedCellKeys.has(getGridCellKey(cell))) continue;
      const dr = row - origin.row;
      const dc = column - origin.column;
      const distance = dr * dr + dc * dc;
      const manhattan = Math.abs(dr) + Math.abs(dc);
      if (
        best === null ||
        distance < best.distance ||
        (distance === best.distance && manhattan < best.manhattan) ||
        (distance === best.distance &&
          manhattan === best.manhattan &&
          (row < best.cell.row || (row === best.cell.row && column < best.cell.column)))
      ) {
        best = { cell, distance, manhattan };
      }
    }
  }

  return best ? best.cell : null;
}

/**
 * Resolves icon ids into unique, in-bounds grid cells. Saved grid positions win
 * over default slots; legacy pixel positions snap to the nearest cell, and
 * collisions move the later icon to the closest free cell instead of stacking.
 */
export function resolveIconGridLayout(
  iconIds: readonly string[],
  savedPositions: Readonly<Record<string, IconPoint>>,
  viewportWidth: number,
  viewportHeight: number,
): ResolvedIconLayout {
  const dimensions = getGridDimensions(viewportWidth, viewportHeight);
  const positions: Record<string, IconPoint> = {};
  const cells: Record<string, GridCell> = {};
  const cellOwners: Record<string, string> = {};
  const occupied = new Set<string>();

  const assign = (iconId: string, cell: GridCell): void => {
    const key = getGridCellKey(cell);
    positions[iconId] = clampIconPosition(
      getGridCellPosition(cell),
      viewportWidth,
      viewportHeight,
    );
    cells[iconId] = cell;
    cellOwners[key] = iconId;
    occupied.add(key);
  };

  // Reserve valid saved positions first so user moves are not displaced by
  // another icon's default slot.
  for (const iconId of iconIds) {
    const saved = savedPositions[iconId];
    if (!saved) continue;
    const desired = getNearestGridCell(saved, viewportWidth, viewportHeight);
    const desiredKey = getGridCellKey(desired);
    const cell = occupied.has(desiredKey)
      ? findNearestFreeGridCell(desired, occupied, viewportWidth, viewportHeight)
      : desired;
    if (cell) assign(iconId, cell);
  }

  for (let index = 0; index < iconIds.length; index += 1) {
    const iconId = iconIds[index];
    if (!iconId || cells[iconId]) continue;
    const defaultCell = getDefaultIconCell(index, viewportHeight);
    const desired: GridCell = {
      column: clampInt(defaultCell.column, 0, dimensions.columns - 1),
      row: clampInt(defaultCell.row, 0, dimensions.rows - 1),
    };
    const desiredKey = getGridCellKey(desired);
    const cell = occupied.has(desiredKey)
      ? findNearestFreeGridCell(desired, occupied, viewportWidth, viewportHeight)
      : desired;
    if (cell) assign(iconId, cell);
  }

  // Only reachable on impossibly small viewports with more icons than cells.
  // Keep every icon renderable rather than dropping it from the desktop.
  for (let index = 0; index < iconIds.length; index += 1) {
    const iconId = iconIds[index];
    if (!iconId || positions[iconId]) continue;
    const fallback = savedPositions[iconId] ?? getDefaultIconPosition(index, viewportHeight);
    positions[iconId] = clampIconPosition(fallback, viewportWidth, viewportHeight);
  }

  return { positions, cells, cellOwners };
}

export function getVisibleDesktopIcons(unlockedEggs: readonly EasterEggId[]): DesktopIconDefinition[] {
  return desktopIcons.filter((icon) => icon.requiresEgg === null || unlockedEggs.includes(icon.requiresEgg));
}
