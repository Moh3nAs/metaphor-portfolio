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

export interface IconPoint {
  x: number;
  y: number;
}

export function getDefaultIconPosition(index: number, viewportHeight: number): IconPoint {
  const rowsPerColumn = Math.max(
    1,
    Math.floor((Math.max(1, viewportHeight) - DESKTOP_GRID.bottomMargin) / DESKTOP_GRID.rowGap),
  );
  const column = Math.floor(index / rowsPerColumn);
  const row = index % rowsPerColumn;
  return {
    x: DESKTOP_GRID.startX + column * DESKTOP_GRID.columnGap,
    y: DESKTOP_GRID.startY + row * DESKTOP_GRID.rowGap,
  };
}

export function clampIconPosition(
  position: IconPoint,
  viewportWidth: number,
  viewportHeight: number,
): IconPoint {
  const iconWidth = 90;
  const iconHeight = 86;
  return {
    x: Math.min(Math.max(2, Math.round(position.x)), Math.max(2, viewportWidth - iconWidth)),
    y: Math.min(Math.max(2, Math.round(position.y)), Math.max(2, viewportHeight - iconHeight)),
  };
}

export function getVisibleDesktopIcons(unlockedEggs: readonly EasterEggId[]): DesktopIconDefinition[] {
  return desktopIcons.filter((icon) => icon.requiresEgg === null || unlockedEggs.includes(icon.requiresEgg));
}
