import { create } from "zustand";
import {
  getAppMeta,
  getAppMetaByPath,
  isPathForApp,
  normalizeRoute,
} from "@/os/application-registry/metadata";
import { useSettingsStore } from "@/stores/settingsStore";
import type { AppId, PixelBounds } from "@/types/app";

export interface WindowInstance {
  id: string;
  appId: AppId;
  history: string[];
  historyIndex: number;
  bounds: PixelBounds;
  /** Bounds to restore when a maximized window is un-maximized. */
  restoreBounds: PixelBounds | null;
  minimized: boolean;
  maximized: boolean;
  refreshToken: number;
  resetToken: number;
  openedAt: number;
}

export interface WindowViewport {
  width: number;
  height: number;
}

export type OpenWindowResult =
  | { ok: true; id: string; created: boolean }
  | { ok: false; reason: "limit"; limit: number };

export interface SyncPathResult {
  ok: boolean;
  reason?: "limit";
  limit?: number;
}

export interface OpenWindowOptions {
  path?: string;
  historyMode?: "push" | "replace";
}

export interface WindowStoreState {
  windows: Record<string, WindowInstance>;
  /** Stacking order from bottom to top. */
  stack: string[];
  activeId: string | null;
  viewport: WindowViewport;
  announcement: { sequence: number; text: string } | null;
  announcementSequence: number;
  nextInstanceNumber: number;

  setViewport: (width: number, height: number) => void;
  openWindow: (appId: AppId, options?: OpenWindowOptions) => OpenWindowResult;
  closeWindow: (id: string) => string | null;
  minimizeWindow: (id: string) => void;
  restoreWindow: (id: string) => void;
  focusWindow: (id: string) => void;
  toggleMaximize: (id: string) => void;
  setBounds: (id: string, bounds: PixelBounds) => void;
  refreshWindow: (id: string) => void;
  resetWindow: (id: string) => void;
  pushHistory: (id: string, path: string) => void;
  replaceHistory: (id: string, path: string) => void;
  goToHistoryIndex: (id: string, index: number) => void;
  syncToPath: (path: string) => SyncPathResult;
  cycleFocus: (reverse?: boolean) => void;
  resetWindows: () => void;
}

export const INITIAL_VIEWPORT: WindowViewport = { width: 1280, height: 720 };
const TITLEBAR_VISIBLE_X = 120;
const TITLEBAR_VISIBLE_Y = 44;
const MAX_HISTORY_ENTRIES = 60;

export function currentPathOf(window: WindowInstance): string {
  return window.history[window.historyIndex] ?? window.history[window.history.length - 1] ?? "/";
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Keeps windows resizable and reachable: size stays within the app limits and
 * viewport, while enough title bar remains on screen to drag the window back.
 */
export function clampBoundsToViewport(
  bounds: PixelBounds,
  minSize: { width: number; height: number },
  maxSize: { width: number; height: number },
  viewport: WindowViewport,
): PixelBounds {
  const viewportWidth = Math.max(1, viewport.width);
  const viewportHeight = Math.max(1, viewport.height);
  const minWidth = Math.min(minSize.width, viewportWidth);
  const minHeight = Math.min(minSize.height, viewportHeight);
  const maxWidth = Math.max(minWidth, Math.min(maxSize.width, viewportWidth));
  const maxHeight = Math.max(minHeight, Math.min(maxSize.height, viewportHeight));
  const width = clamp(Math.round(bounds.width), minWidth, maxWidth);
  const height = clamp(Math.round(bounds.height), minHeight, maxHeight);
  const visibleX = Math.min(TITLEBAR_VISIBLE_X, width, viewportWidth);
  const minX = Math.min(0, visibleX - width);
  const maxX = Math.max(0, viewportWidth - visibleX);
  const x = clamp(Math.round(bounds.x), minX, maxX);
  const maxY = Math.max(0, viewportHeight - TITLEBAR_VISIBLE_Y);
  const y = clamp(Math.round(bounds.y), 0, maxY);
  return { x, y, width, height };
}

export function computeInitialBounds(
  appId: AppId,
  viewport: WindowViewport,
  cascadeIndex: number,
): PixelBounds {
  const meta = getAppMeta(appId);
  const safeViewport = {
    width: Math.max(320, viewport.width),
    height: Math.max(260, viewport.height),
  };
  const width = Math.min(meta.defaultSize.width, Math.max(meta.minSize.width, safeViewport.width - 20));
  const height = Math.min(meta.defaultSize.height, Math.max(meta.minSize.height, safeViewport.height - 20));
  const easedWidth = Math.min(width, safeViewport.width);
  const easedHeight = Math.min(height, safeViewport.height);
  const slot = cascadeIndex % 6;
  const offset = (slot - 2) * 22;
  const centeredX = (safeViewport.width - easedWidth) / 2;
  const centeredY = Math.max(8, (safeViewport.height - easedHeight) / 2 - 8);
  return clampBoundsToViewport(
    {
      x: Math.round(centeredX + offset),
      y: Math.round(centeredY + slot * 14),
      width: easedWidth,
      height: easedHeight,
    },
    meta.minSize,
    meta.maxSize,
    viewport,
  );
}

function buildHistory(meta: ReturnType<typeof getAppMeta>, appId: AppId, requestedPath?: string) {
  const path =
    requestedPath && isPathForApp(appId, requestedPath)
      ? normalizeRoute(requestedPath)
      : meta.defaultRoute;
  return { history: [path], historyIndex: 0 };
}

function topVisibleWindow(
  stack: readonly string[],
  windows: Record<string, WindowInstance>,
  excludeId?: string,
): string | null {
  for (let index = stack.length - 1; index >= 0; index -= 1) {
    const id = stack[index];
    if (!id || id === excludeId) continue;
    const candidate = windows[id];
    if (candidate && !candidate.minimized) return id;
  }
  return null;
}

function moveToTop(stack: readonly string[], id: string): string[] {
  return [...stack.filter((entry) => entry !== id), id];
}

function nextAnnouncement(state: WindowStoreState, text: string) {
  const sequence = state.announcementSequence + 1;
  return { announcement: { sequence, text }, announcementSequence: sequence };
}

function findHistoryIndex(history: readonly string[], currentIndex: number, path: string): number {
  let bestIndex = -1;
  let bestDistance = Number.POSITIVE_INFINITY;
  history.forEach((entry, index) => {
    if (entry !== path) return;
    const distance = Math.abs(index - currentIndex);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestIndex = index;
    }
  });
  return bestIndex;
}

export const useWindowStore = create<WindowStoreState>()((set, get) => ({
  windows: {},
  stack: [],
  activeId: null,
  viewport: INITIAL_VIEWPORT,
  announcement: null,
  announcementSequence: 0,
  nextInstanceNumber: 1,

  setViewport: (width, height) =>
    set((state) => {
      const viewport = {
        width: Math.max(320, Math.round(width)),
        height: Math.max(240, Math.round(height)),
      };
      if (viewport.width === state.viewport.width && viewport.height === state.viewport.height) {
        return state;
      }
      const nextWindows: Record<string, WindowInstance> = {};
      for (const [id, window] of Object.entries(state.windows)) {
        const meta = getAppMeta(window.appId);
        if (window.maximized) {
          nextWindows[id] = {
            ...window,
            bounds: { x: 0, y: 0, width: viewport.width, height: viewport.height },
          };
        } else {
          nextWindows[id] = {
            ...window,
            bounds: clampBoundsToViewport(window.bounds, meta.minSize, meta.maxSize, viewport),
            restoreBounds: window.restoreBounds
              ? clampBoundsToViewport(window.restoreBounds, meta.minSize, meta.maxSize, viewport)
              : null,
          };
        }
      }
      return { viewport, windows: nextWindows };
    }),

  openWindow: (appId, options) => {
    const state = get();
    const meta = getAppMeta(appId);
    const existing = Object.values(state.windows).find((window) => window.appId === appId);

    if (existing) {
      const currentPath = currentPathOf(existing);
      const requestedPath = options?.path ? normalizeRoute(options.path) : null;
      const shouldChangePath =
        requestedPath !== null && isPathForApp(appId, requestedPath) && requestedPath !== currentPath;

      set((current) => {
        const target = current.windows[existing.id];
        if (!target) return current;
        const mode = options?.historyMode ?? "push";
        let history = target.history;
        let historyIndex = target.historyIndex;
        if (shouldChangePath && requestedPath) {
          if (mode === "replace") {
            history = target.history.map((entry, index) =>
              index === target.historyIndex ? requestedPath : entry,
            );
          } else {
            history = [...target.history.slice(0, target.historyIndex + 1), requestedPath].slice(
              -MAX_HISTORY_ENTRIES,
            );
            historyIndex = history.length - 1;
          }
        }
        const wasInactive = current.activeId !== target.id || target.minimized;
        return {
          windows: {
            ...current.windows,
            [target.id]: { ...target, history, historyIndex, minimized: false },
          },
          stack: moveToTop(current.stack, target.id),
          activeId: target.id,
          ...(wasInactive
            ? { ...nextAnnouncement(current, `${meta.name} focused.`) }
            : {}),
        };
      });
      return { ok: true, id: existing.id, created: false };
    }

    const limit = useSettingsStore.getState().maxWindows;
    const openCount = Object.keys(state.windows).length;
    if (openCount >= limit) {
      return { ok: false, reason: "limit", limit };
    }

    const id =
      meta.lifecycle === "singleton" ? appId : `${appId}:${state.nextInstanceNumber}`;
    const { history, historyIndex } = buildHistory(meta, appId, options?.path);
    const bounds = computeInitialBounds(appId, state.viewport, openCount);
    const instance: WindowInstance = {
      id,
      appId,
      history,
      historyIndex,
      bounds,
      restoreBounds: null,
      minimized: false,
      maximized: false,
      refreshToken: 0,
      resetToken: 0,
      openedAt: Date.now(),
    };

    set((current) => ({
      windows: { ...current.windows, [id]: instance },
      stack: [...current.stack.filter((entry) => entry !== id), id],
      activeId: id,
      nextInstanceNumber: current.nextInstanceNumber + 1,
      ...nextAnnouncement(current, `${meta.name} opened.`),
    }));
    return { ok: true, id, created: true };
  },

  closeWindow: (id) => {
    const state = get();
    const target = state.windows[id];
    if (!target) return state.activeId;
    const meta = getAppMeta(target.appId);
    const remainingWindows = { ...state.windows };
    delete remainingWindows[id];
    const remainingStack = state.stack.filter((entry) => entry !== id);
    const nextActive =
      state.activeId === id ? topVisibleWindow(remainingStack, remainingWindows) : state.activeId;
    set((current) => ({
      windows: remainingWindows,
      stack: remainingStack,
      activeId: nextActive,
      ...nextAnnouncement(current, `${meta.name} closed.`),
    }));
    return nextActive;
  },

  minimizeWindow: (id) => {
    const state = get();
    const target = state.windows[id];
    if (!target || target.minimized) return;
    const meta = getAppMeta(target.appId);
    const windows = { ...state.windows, [id]: { ...target, minimized: true } };
    const nextActive =
      state.activeId === id ? topVisibleWindow(state.stack, windows, id) : state.activeId;
    set((current) => ({
      windows,
      activeId: nextActive,
      ...nextAnnouncement(current, `${meta.name} minimized.`),
    }));
  },

  restoreWindow: (id) => {
    const state = get();
    const target = state.windows[id];
    if (!target) return;
    const meta = getAppMeta(target.appId);
    const wasMinimized = target.minimized;
    const wasActiveAndTop = state.activeId === id && state.stack[state.stack.length - 1] === id;
    set((current) => ({
      windows: { ...current.windows, [id]: { ...target, minimized: false } },
      stack: moveToTop(current.stack, id),
      activeId: id,
      ...(!wasActiveAndTop
        ? {
            ...nextAnnouncement(
              current,
              wasMinimized ? `${meta.name} restored.` : `${meta.name} focused.`,
            ),
          }
        : {}),
    }));
  },

  focusWindow: (id) => {
    const state = get();
    const target = state.windows[id];
    if (!target) return;
    const meta = getAppMeta(target.appId);
    const alreadyFocused =
      state.activeId === id && !target.minimized && state.stack[state.stack.length - 1] === id;
    set((current) => ({
      windows: target.minimized
        ? { ...current.windows, [id]: { ...target, minimized: false } }
        : current.windows,
      stack: alreadyFocused ? current.stack : moveToTop(current.stack, id),
      activeId: id,
      ...(alreadyFocused ? {} : { ...nextAnnouncement(current, `${meta.name} focused.`) }),
    }));
  },

  toggleMaximize: (id) => {
    const state = get();
    const target = state.windows[id];
    if (!target) return;
    const meta = getAppMeta(target.appId);
    if (!meta.resizable && meta.maxSize.width === meta.minSize.width) return;
    const viewport = state.viewport;
    const nextWindow: WindowInstance = target.maximized
      ? {
          ...target,
          maximized: false,
          bounds: clampBoundsToViewport(
            target.restoreBounds ?? computeInitialBounds(target.appId, viewport, 0),
            meta.minSize,
            meta.maxSize,
            viewport,
          ),
          restoreBounds: null,
        }
      : {
          ...target,
          maximized: true,
          restoreBounds: target.bounds,
          bounds: { x: 0, y: 0, width: viewport.width, height: viewport.height },
        };
    set((current) => ({
      windows: { ...current.windows, [id]: nextWindow },
      stack: moveToTop(current.stack, id),
      activeId: id,
      ...nextAnnouncement(
        current,
        `${meta.name} ${nextWindow.maximized ? "maximized" : "restored"}.`,
      ),
    }));
  },

  setBounds: (id, bounds) => {
    const state = get();
    const target = state.windows[id];
    if (!target || target.maximized) return;
    const meta = getAppMeta(target.appId);
    const nextBounds = clampBoundsToViewport(bounds, meta.minSize, meta.maxSize, state.viewport);
    set({
      windows: {
        ...state.windows,
        [id]: { ...target, bounds: nextBounds },
      },
    });
  },

  refreshWindow: (id) => {
    const state = get();
    const target = state.windows[id];
    if (!target) return;
    const meta = getAppMeta(target.appId);
    set((current) => ({
      windows: {
        ...current.windows,
        [id]: { ...target, refreshToken: target.refreshToken + 1 },
      },
      ...nextAnnouncement(current, `${meta.name} refreshed.`),
    }));
  },

  resetWindow: (id) => {
    const state = get();
    const target = state.windows[id];
    if (!target) return;
    const meta = getAppMeta(target.appId);
    set((current) => ({
      windows: {
        ...current.windows,
        [id]: { ...target, resetToken: target.resetToken + 1 },
      },
      ...nextAnnouncement(current, `${meta.name} reset.`),
    }));
  },

  pushHistory: (id, path) => {
    const normalized = normalizeRoute(path);
    set((state) => {
      const target = state.windows[id];
      if (!target) return state;
      if (currentPathOf(target) === normalized) return state;
      const truncated = target.history.slice(0, target.historyIndex + 1);
      const history = [...truncated, normalized].slice(-MAX_HISTORY_ENTRIES);
      return {
        windows: {
          ...state.windows,
          [id]: { ...target, history, historyIndex: history.length - 1 },
        },
      };
    });
  },

  replaceHistory: (id, path) => {
    const normalized = normalizeRoute(path);
    set((state) => {
      const target = state.windows[id];
      if (!target) return state;
      if (currentPathOf(target) === normalized) return state;
      const history = target.history.map((entry, index) =>
        index === target.historyIndex ? normalized : entry,
      );
      return {
        windows: {
          ...state.windows,
          [id]: { ...target, history },
        },
      };
    });
  },

  goToHistoryIndex: (id, index) => {
    set((state) => {
      const target = state.windows[id];
      if (!target) return state;
      if (index < 0 || index >= target.history.length || index === target.historyIndex) return state;
      return {
        windows: {
          ...state.windows,
          [id]: { ...target, historyIndex: index },
        },
      };
    });
  },

  syncToPath: (path) => {
    const normalized = normalizeRoute(path);
    if (normalized === "/") {
      if (get().activeId !== null) set({ activeId: null });
      return { ok: true };
    }

    const match = getAppMetaByPath(normalized);
    if (!match) return { ok: true };

    const state = get();
    const existing = Object.values(state.windows).find((window) => window.appId === match.appId);
    if (!existing) {
      const result = get().openWindow(match.appId, { path: normalized });
      if (!result.ok) {
        return { ok: false, reason: "limit", limit: result.limit };
      }
      return { ok: true };
    }

    const meta = getAppMeta(match.appId);
    set((current) => {
      const target = current.windows[existing.id];
      if (!target) return current;
      const currentIndex = target.historyIndex;
      const matchedIndex = findHistoryIndex(target.history, currentIndex, normalized);
      let history = target.history;
      let historyIndex = currentIndex;
      if (matchedIndex >= 0) {
        historyIndex = matchedIndex;
      } else {
        history = [...target.history.slice(0, currentIndex + 1), normalized].slice(
          -MAX_HISTORY_ENTRIES,
        );
        historyIndex = history.length - 1;
      }
      const alreadyFocused =
        current.activeId === target.id && !target.minimized && historyIndex === currentIndex;
      return {
        windows: {
          ...current.windows,
          [target.id]: { ...target, history, historyIndex, minimized: false },
        },
        stack: alreadyFocused ? current.stack : moveToTop(current.stack, target.id),
        activeId: target.id,
        ...(alreadyFocused ? {} : nextAnnouncement(current, `${meta.name} focused.`)),
      };
    });
    return { ok: true };
  },

  cycleFocus: (reverse = false) => {
    const state = get();
    const visible = state.stack.filter((id) => state.windows[id] && !state.windows[id]?.minimized);
    if (visible.length === 0) return;
    const activeIndex = state.activeId ? visible.indexOf(state.activeId) : -1;
    const nextIndex = reverse
      ? (activeIndex + 1) % visible.length
      : activeIndex <= 0
        ? visible.length - 1
        : activeIndex - 1;
    const nextId = visible[nextIndex];
    if (nextId) get().focusWindow(nextId);
  },

  resetWindows: () =>
    set({
      windows: {},
      stack: [],
      activeId: null,
      nextInstanceNumber: 1,
    }),
}));

export function selectActiveWindow(state: WindowStoreState): WindowInstance | null {
  return state.activeId ? state.windows[state.activeId] ?? null : null;
}

export function selectActiveRoute(state: WindowStoreState): string | null {
  const active = selectActiveWindow(state);
  return active ? currentPathOf(active) : null;
}

export { currentPathOf as getWindowCurrentPath };
