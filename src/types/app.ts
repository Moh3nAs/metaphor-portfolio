/**
 * Shared application identifiers. Kept free of React and UI concerns so
 * content modules and OS infrastructure can depend on the same contract.
 */
export type AppId =
  | "my-computer"
  | "about"
  | "experience"
  | "projects"
  | "skills"
  | "resume"
  | "contact"
  | "control-panel"
  | "notepad"
  | "terminal"
  | "paint"
  | "help"
  | "recycle-bin"
  | "secret"
  | "minesweeper"
  | "snake";

export type PixelIconName =
  | "my-computer"
  | "about"
  | "experience"
  | "projects"
  | "skills"
  | "resume"
  | "contact"
  | "control-panel"
  | "notepad"
  | "terminal"
  | "paint"
  | "games"
  | "minesweeper"
  | "snake"
  | "help"
  | "folder"
  | "search"
  | "recycle-bin"
  | "shutdown"
  | "secret"
  | "clippy";

export type WindowLifecycle = "singleton" | "standard";

export interface WindowSize {
  width: number;
  height: number;
}

export interface PixelBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type AppCategory = "portfolio" | "accessory" | "game" | "system" | "hidden";

export interface AppMeta {
  id: AppId;
  name: string;
  shortName: string;
  description: string;
  icon: PixelIconName;
  category: AppCategory;
  defaultRoute: string;
  /** Routes that belong to this application. Prefixes end with `/`. */
  routes: string[];
  defaultSize: WindowSize;
  minSize: WindowSize;
  maxSize: WindowSize;
  resizable: boolean;
  lifecycle: WindowLifecycle;
  showInStartMenu: boolean;
}

export type RouteMatch = {
  appId: AppId;
  route: string;
};
