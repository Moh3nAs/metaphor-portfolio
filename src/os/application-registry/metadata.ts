import type { AppId, AppMeta, RouteMatch } from "@/types/app";

/**
 * Pure application metadata shared by the window manager, router and content.
 * UI entry points live in `registry.tsx` so this module stays importable by
 * unit tests and non-React code without pulling in application bundles.
 */
export const appMetadata: AppMeta[] = [
  {
    id: "my-computer",
    name: "My Computer",
    shortName: "My Computer",
    description: "Browse my professional world as a computer filesystem.",
    icon: "my-computer",
    category: "system",
    defaultRoute: "/my-computer",
    routes: ["/my-computer"],
    defaultSize: { width: 760, height: 520 },
    minSize: { width: 400, height: 320 },
    maxSize: { width: 1180, height: 860 },
    resizable: true,
    lifecycle: "singleton",
    showInStartMenu: true,
  },
  {
    id: "about",
    name: "About Me",
    shortName: "About Me",
    description: "Personal and professional profile, approach to work, and background.",
    icon: "about",
    category: "portfolio",
    defaultRoute: "/about",
    routes: ["/about"],
    defaultSize: { width: 760, height: 580 },
    minSize: { width: 360, height: 300 },
    maxSize: { width: 1100, height: 900 },
    resizable: true,
    lifecycle: "singleton",
    showInStartMenu: true,
  },
  {
    id: "experience",
    name: "Experience",
    shortName: "Experience",
    description: "Professional experience presented as company folders and records.",
    icon: "experience",
    category: "portfolio",
    defaultRoute: "/experience",
    routes: ["/experience"],
    defaultSize: { width: 900, height: 620 },
    minSize: { width: 380, height: 320 },
    maxSize: { width: 1280, height: 920 },
    resizable: true,
    lifecycle: "singleton",
    showInStartMenu: true,
  },
  {
    id: "projects",
    name: "Projects",
    shortName: "Projects",
    description: "Case studies presented as project folders with a detailed viewer.",
    icon: "projects",
    category: "portfolio",
    defaultRoute: "/projects",
    routes: ["/projects", "/projects/"],
    defaultSize: { width: 960, height: 650 },
    minSize: { width: 400, height: 340 },
    maxSize: { width: 1320, height: 940 },
    resizable: true,
    lifecycle: "singleton",
    showInStartMenu: true,
  },
  {
    id: "skills",
    name: "Skills",
    shortName: "Skills",
    description: "Technologies and capabilities grouped as installed components.",
    icon: "skills",
    category: "portfolio",
    defaultRoute: "/skills",
    routes: ["/skills"],
    defaultSize: { width: 900, height: 620 },
    minSize: { width: 360, height: 320 },
    maxSize: { width: 1240, height: 920 },
    resizable: true,
    lifecycle: "singleton",
    showInStartMenu: true,
  },
  {
    id: "resume",
    name: "Resume",
    shortName: "Resume",
    description: "Structured resume with PDF download and print-friendly view.",
    icon: "resume",
    category: "portfolio",
    defaultRoute: "/resume",
    routes: ["/resume"],
    defaultSize: { width: 880, height: 660 },
    minSize: { width: 380, height: 340 },
    maxSize: { width: 1180, height: 940 },
    resizable: true,
    lifecycle: "singleton",
    showInStartMenu: true,
  },
  {
    id: "contact",
    name: "Contact",
    shortName: "Contact",
    description: "Contact channels, copy-to-clipboard details and a validated message form.",
    icon: "contact",
    category: "portfolio",
    defaultRoute: "/contact",
    routes: ["/contact"],
    defaultSize: { width: 880, height: 640 },
    minSize: { width: 380, height: 340 },
    maxSize: { width: 1180, height: 920 },
    resizable: true,
    lifecycle: "singleton",
    showInStartMenu: true,
  },
  {
    id: "control-panel",
    name: "Control Panel",
    shortName: "Control Panel",
    description: "Wallpaper, sound, motion, Clippy, theme, accessibility and window preferences.",
    icon: "control-panel",
    category: "system",
    defaultRoute: "/control-panel",
    routes: ["/control-panel"],
    defaultSize: { width: 840, height: 620 },
    minSize: { width: 380, height: 340 },
    maxSize: { width: 1120, height: 900 },
    resizable: true,
    lifecycle: "singleton",
    showInStartMenu: true,
  },
  {
    id: "notepad",
    name: "Notepad",
    shortName: "Notepad",
    description: "A plain text editor that saves named notes on the desktop (up to three).",
    icon: "notepad",
    category: "accessory",
    defaultRoute: "/notepad",
    routes: ["/notepad"],
    defaultSize: { width: 640, height: 500 },
    minSize: { width: 320, height: 280 },
    maxSize: { width: 1000, height: 820 },
    resizable: true,
    lifecycle: "singleton",
    showInStartMenu: true,
  },
  {
    id: "terminal",
    name: "Terminal",
    shortName: "Terminal",
    description: "A safe, simulated portfolio terminal with real content-backed commands.",
    icon: "terminal",
    category: "accessory",
    defaultRoute: "/terminal",
    routes: ["/terminal"],
    defaultSize: { width: 720, height: 480 },
    minSize: { width: 340, height: 280 },
    maxSize: { width: 1100, height: 800 },
    resizable: true,
    lifecycle: "singleton",
    showInStartMenu: true,
  },
  {
    id: "paint",
    name: "Paint",
    shortName: "Paint",
    description: "Pixel-art drawing with pencil, fill, shapes, palette and PNG export.",
    icon: "paint",
    category: "accessory",
    defaultRoute: "/paint",
    routes: ["/paint"],
    defaultSize: { width: 940, height: 640 },
    minSize: { width: 360, height: 380 },
    maxSize: { width: 1320, height: 940 },
    resizable: true,
    lifecycle: "singleton",
    showInStartMenu: true,
  },
  {
    id: "help",
    name: "Help",
    shortName: "Help",
    description: "Shortcuts, navigation help and tips for using Mohsen OS 98.",
    icon: "help",
    category: "system",
    defaultRoute: "/help",
    routes: ["/help"],
    defaultSize: { width: 800, height: 620 },
    minSize: { width: 360, height: 320 },
    maxSize: { width: 1100, height: 900 },
    resizable: true,
    lifecycle: "singleton",
    showInStartMenu: true,
  },
  {
    id: "recycle-bin",
    name: "Recycle Bin",
    shortName: "Recycle Bin",
    description: "A playful bin of discarded web development relics.",
    icon: "recycle-bin",
    category: "hidden",
    defaultRoute: "/recycle-bin",
    routes: ["/recycle-bin"],
    defaultSize: { width: 660, height: 460 },
    minSize: { width: 320, height: 280 },
    maxSize: { width: 960, height: 760 },
    resizable: true,
    lifecycle: "singleton",
    showInStartMenu: false,
  },
  {
    id: "secret",
    name: "Secret",
    shortName: "Secret",
    description: "A hidden room unlocked by curious visitors.",
    icon: "secret",
    category: "hidden",
    defaultRoute: "/secret",
    routes: ["/secret"],
    defaultSize: { width: 680, height: 520 },
    minSize: { width: 320, height: 300 },
    maxSize: { width: 980, height: 800 },
    resizable: true,
    lifecycle: "singleton",
    showInStartMenu: false,
  },
  {
    id: "minesweeper",
    name: "Minesweeper",
    shortName: "Minesweeper",
    description: "The classic mine-finding puzzle with three difficulties.",
    icon: "minesweeper",
    category: "game",
    defaultRoute: "/games/minesweeper",
    routes: ["/games/minesweeper"],
    defaultSize: { width: 600, height: 640 },
    minSize: { width: 360, height: 440 },
    maxSize: { width: 1280, height: 940 },
    resizable: true,
    lifecycle: "singleton",
    showInStartMenu: true,
  },
  {
    id: "snake",
    name: "Snake",
    shortName: "Snake",
    description: "A pixel-art Snake game with keyboard, swipe and on-screen controls.",
    icon: "snake",
    category: "game",
    defaultRoute: "/games/snake",
    routes: ["/games/snake"],
    defaultSize: { width: 560, height: 660 },
    minSize: { width: 340, height: 520 },
    maxSize: { width: 900, height: 940 },
    resizable: true,
    lifecycle: "singleton",
    showInStartMenu: true,
  },
];

export function getAppMeta(appId: AppId): AppMeta {
  const meta = appMetadata.find((entry) => entry.id === appId);
  if (!meta) {
    throw new Error(`Application "${appId}" is not registered.`);
  }
  return meta;
}

/** Removes trailing slashes and collapses repeated slashes, keeping query/hash. */
export function normalizeRoute(input: string): string {
  const trimmed = input.trim();
  if (trimmed.length === 0) return "/";
  const [beforeHash, ...hashParts] = trimmed.split("#");
  const hash = hashParts.length > 0 ? `#${hashParts.join("#")}` : "";
  const [pathnamePart, ...queryParts] = (beforeHash ?? "").split("?");
  const query = queryParts.length > 0 ? `?${queryParts.join("?")}` : "";
  let pathname = (pathnamePart ?? "").replace(/\/{2,}/g, "/");
  if (!pathname.startsWith("/")) pathname = `/${pathname}`;
  if (pathname.length > 1) pathname = pathname.replace(/\/+$/, "");
  return `${pathname}${query}${hash}`;
}

/** Extracts only the pathname segment from a route, query or hash. */
export function getPathname(route: string): string {
  const withoutHash = route.split("#")[0] ?? "";
  const withoutQuery = withoutHash.split("?")[0] ?? "";
  return normalizeRoute(withoutQuery);
}

export function isPathForApp(appId: AppId, path: string): boolean {
  const meta = getAppMeta(appId);
  const pathname = getPathname(path);
  return meta.routes.some((route) =>
    route.endsWith("/") ? pathname.startsWith(route) && pathname.length > route.length : pathname === route,
  );
}

/**
 * Resolves a URL to the owning application. Uses the longest matching route
 * so `/projects/my-project` maps to Projects while unknown paths return null.
 */
export function getAppMetaByPath(path: string): RouteMatch | null {
  const pathname = getPathname(path);
  if (pathname === "/") return null;
  let best: RouteMatch | null = null;
  for (const meta of appMetadata) {
    for (const route of meta.routes) {
      const matches = route.endsWith("/")
        ? pathname.startsWith(route) && pathname.length > route.length
        : pathname === route;
      if (!matches) continue;
      if (!best || route.length > best.route.length) {
        best = { appId: meta.id, route: pathname };
      }
    }
  }
  return best;
}

export function getStartMenuApps(): AppMeta[] {
  return appMetadata.filter((meta) => meta.showInStartMenu && meta.category === "portfolio");
}
