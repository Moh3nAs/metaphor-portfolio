"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { RouteNotFoundDialog } from "@/components/dialogs/RouteNotFoundDialog";
import { WindowLimitDialog } from "@/components/dialogs/WindowLimitDialog";
import {
  getAppMeta,
  getAppMetaByPath,
  isPathForApp,
  normalizeRoute,
} from "@/os/application-registry/metadata";
import { playSystemSound } from "@/os/sound/soundManager";
import { currentPathOf, useWindowStore } from "@/os/window-manager/windowStore";
import { notify } from "@/stores/notificationStore";
import type { AppId } from "@/types/app";

export interface OpenAppOptions {
  historyMode?: "push" | "replace";
}

export interface DesktopLauncher {
  openApp: (appId: AppId, path?: string, options?: OpenAppOptions) => void;
  navigateWindow: (windowId: string, path: string, options?: { replace?: boolean }) => void;
  closeWindow: (windowId: string) => void;
  minimizeWindow: (windowId: string) => void;
  restoreWindow: (windowId: string) => void;
  focusWindow: (windowId: string) => void;
  refreshWindow: (windowId: string) => void;
  resetWindow: (windowId: string) => void;
  goBack: (windowId: string) => void;
  goForward: (windowId: string) => void;
  toggleTaskbarWindow: (windowId: string) => void;
  /** Reconciles the window store with the current browser URL. */
  syncFromBrowser: () => void;
  /** Closes every window and returns to the desktop. */
  showDesktop: () => void;
  /** Moves focus to the next (or previous) visible window and updates the URL. */
  cycleWindows: (reverse: boolean) => void;
}

interface PendingLimitRequest {
  appId: AppId;
  path?: string;
  historyMode?: "push" | "replace";
  limit: number;
}

const DesktopLauncherContext = createContext<DesktopLauncher | null>(null);

function browserRoute(): string {
  if (typeof window === "undefined") return "/";
  return normalizeRoute(`${window.location.pathname}${window.location.search}${window.location.hash}`);
}

export function DesktopLauncherProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [limitRequest, setLimitRequest] = useState<PendingLimitRequest | null>(null);
  const [unknownRoute, setUnknownRoute] = useState<string | null>(null);

  const syncUrl = useCallback(
    (route: string, mode: "push" | "replace") => {
      const normalized = normalizeRoute(route);
      if (browserRoute() === normalized) return;
      if (mode === "replace") {
        router.replace(normalized, { scroll: false });
      } else {
        router.push(normalized, { scroll: false });
      }
    },
    [router],
  );

  const openApp = useCallback<DesktopLauncher["openApp"]>(
    (appId, path, options) => {
      const result = useWindowStore.getState().openWindow(appId, {
        path,
        historyMode: options?.historyMode ?? "push",
      });
      if (!result.ok) {
        playSystemSound("error");
        setLimitRequest({
          appId,
          path,
          historyMode: options?.historyMode,
          limit: result.limit,
        });
        return;
      }
      setUnknownRoute(null);
      const opened = useWindowStore.getState().windows[result.id];
      if (opened) {
        if (result.created) playSystemSound("open");
        syncUrl(currentPathOf(opened), result.created ? "push" : "replace");
      }
    },
    [syncUrl],
  );

  const focusActiveUrl = useCallback(() => {
    const state = useWindowStore.getState();
    const active = state.activeId ? state.windows[state.activeId] : undefined;
    syncUrl(active ? currentPathOf(active) : "/", "replace");
  }, [syncUrl]);

  const closeWindow = useCallback<DesktopLauncher["closeWindow"]>(
    (windowId) => {
      const before = useWindowStore.getState();
      if (!before.windows[windowId]) return;
      const wasActive = before.activeId === windowId;
      const nextActiveId = before.closeWindow(windowId);
      if (!wasActive) return;
      playSystemSound("close");
      const after = useWindowStore.getState();
      const nextActive = nextActiveId ? after.windows[nextActiveId] : undefined;
      syncUrl(nextActive ? currentPathOf(nextActive) : "/", "replace");
    },
    [syncUrl],
  );

  const minimizeWindow = useCallback<DesktopLauncher["minimizeWindow"]>(
    (windowId) => {
      const before = useWindowStore.getState();
      const target = before.windows[windowId];
      if (!target || target.minimized) return;
      const wasActive = before.activeId === windowId;
      before.minimizeWindow(windowId);
      if (!wasActive) return;
      const after = useWindowStore.getState();
      const nextActive = after.activeId ? after.windows[after.activeId] : undefined;
      syncUrl(nextActive ? currentPathOf(nextActive) : "/", "replace");
    },
    [syncUrl],
  );

  const restoreWindow = useCallback<DesktopLauncher["restoreWindow"]>(
    (windowId) => {
      const store = useWindowStore.getState();
      if (!store.windows[windowId]) return;
      store.restoreWindow(windowId);
      const after = useWindowStore.getState();
      const restored = after.windows[windowId];
      if (restored) syncUrl(currentPathOf(restored), "replace");
    },
    [syncUrl],
  );

  const focusWindow = useCallback<DesktopLauncher["focusWindow"]>(
    (windowId) => {
      const store = useWindowStore.getState();
      if (!store.windows[windowId]) return;
      if (store.activeId === windowId && !store.windows[windowId]?.minimized) return;
      store.focusWindow(windowId);
      const after = useWindowStore.getState();
      const focused = after.windows[windowId];
      if (focused) syncUrl(currentPathOf(focused), "replace");
    },
    [syncUrl],
  );

  const navigateWindow = useCallback<DesktopLauncher["navigateWindow"]>(
    (windowId, path, options) => {
      const store = useWindowStore.getState();
      const target = store.windows[windowId];
      if (!target) return;
      const normalized = normalizeRoute(path);
      if (!isPathForApp(target.appId, normalized)) {
        console.warn(
          `[navigation] Ignoring "${normalized}" because it does not belong to ${target.appId}.`,
        );
        notify({
          title: "Navigation blocked",
          message: `"${normalized}" is not a route of ${getAppMeta(target.appId).name}.`,
          tone: "error",
        });
        return;
      }
      if (store.activeId !== windowId || target.minimized) {
        store.focusWindow(windowId);
      }
      if (options?.replace) {
        store.replaceHistory(windowId, normalized);
      } else {
        store.pushHistory(windowId, normalized);
      }
      const updated = useWindowStore.getState().windows[windowId];
      if (updated) syncUrl(currentPathOf(updated), options?.replace ? "replace" : "push");
    },
    [syncUrl],
  );

  const refreshWindow = useCallback<DesktopLauncher["refreshWindow"]>((windowId) => {
    useWindowStore.getState().refreshWindow(windowId);
  }, []);

  const resetWindow = useCallback<DesktopLauncher["resetWindow"]>((windowId) => {
    useWindowStore.getState().resetWindow(windowId);
  }, []);

  const moveInHistory = useCallback(
    (windowId: string, direction: -1 | 1) => {
      const store = useWindowStore.getState();
      const target = store.windows[windowId];
      if (!target) return;
      const nextIndex = target.historyIndex + direction;
      if (nextIndex < 0 || nextIndex >= target.history.length) return;
      if (store.activeId !== windowId || target.minimized) {
        store.focusWindow(windowId);
      }
      store.goToHistoryIndex(windowId, nextIndex);
      const updated = useWindowStore.getState().windows[windowId];
      if (updated) syncUrl(currentPathOf(updated), "push");
    },
    [syncUrl],
  );

  const goBack = useCallback<DesktopLauncher["goBack"]>(
    (windowId) => moveInHistory(windowId, -1),
    [moveInHistory],
  );
  const goForward = useCallback<DesktopLauncher["goForward"]>(
    (windowId) => moveInHistory(windowId, 1),
    [moveInHistory],
  );

  const toggleTaskbarWindow = useCallback<DesktopLauncher["toggleTaskbarWindow"]>(
    (windowId) => {
      const state = useWindowStore.getState();
      const target = state.windows[windowId];
      if (!target) return;
      if (target.minimized) {
        restoreWindow(windowId);
      } else if (state.activeId === windowId) {
        minimizeWindow(windowId);
      } else {
        focusWindow(windowId);
      }
    },
    [focusWindow, minimizeWindow, restoreWindow],
  );

  const showDesktop = useCallback(() => {
    const store = useWindowStore.getState();
    for (const window of Object.values(store.windows)) {
      if (!window.minimized) store.minimizeWindow(window.id);
    }
    syncUrl("/", "replace");
  }, [syncUrl]);

  const cycleWindows = useCallback(
    (reverse: boolean) => {
      const store = useWindowStore.getState();
      store.cycleFocus(reverse);
      const after = useWindowStore.getState();
      const active = after.activeId ? after.windows[after.activeId] : undefined;
      if (active) syncUrl(currentPathOf(active), "replace");
    },
    [syncUrl],
  );

  const syncFromBrowser = useCallback(() => {
    const route = browserRoute();
    if (route === "/") {
      const store = useWindowStore.getState();
      if (store.activeId !== null) {
        store.syncToPath("/");
      }
      setUnknownRoute(null);
      return;
    }
    const match = getAppMetaByPath(route);
    if (!match) {
      // Ignore app-internal sub-paths that the registry does not know about
      // (for example Next.js internals) — they get the "cannot find" dialog.
      setUnknownRoute(route);
      return;
    }
    const result = useWindowStore.getState().syncToPath(route);
    if (!result.ok) {
      setLimitRequest({ appId: match.appId, path: route, limit: result.limit ?? 0 });
      return;
    }
    setUnknownRoute(null);
  }, []);

  // Keep the window store in sync with Next.js route changes (links, browser
  // back/forward, programmatic navigation) and hash-only history entries.
  // The sync is queued in a microtask so dialog state updates triggered by
  // external route changes do not cause cascading synchronous renders.
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) syncFromBrowser();
    });
    return () => {
      cancelled = true;
    };
  }, [pathname, syncFromBrowser]);

  useEffect(() => {
    const handlePop = () => syncFromBrowser();
    window.addEventListener("popstate", handlePop);
    window.addEventListener("hashchange", handlePop);
    return () => {
      window.removeEventListener("popstate", handlePop);
      window.removeEventListener("hashchange", handlePop);
    };
  }, [syncFromBrowser]);

  const cancelLimit = useCallback(() => {
    if (!limitRequest) return;
    setLimitRequest(null);
    // Nothing was opened, so the URL still points at the requested app. Restore
    // it to whatever is actually on screen.
    focusActiveUrl();
  }, [focusActiveUrl, limitRequest]);

  const handleLimitClose = useCallback(
    (windowIdToClose: string) => {
      if (!limitRequest) return;
      closeWindow(windowIdToClose);
      setLimitRequest(null);
      openApp(limitRequest.appId, limitRequest.path, { historyMode: limitRequest.historyMode });
    },
    [closeWindow, limitRequest, openApp],
  );

  const goHomeFromUnknownRoute = useCallback(() => {
    setUnknownRoute(null);
    useWindowStore.getState().syncToPath("/");
    syncUrl("/", "replace");
  }, [syncUrl]);

  const launcher = useMemo<DesktopLauncher>(
    () => ({
      openApp,
      navigateWindow,
      closeWindow,
      minimizeWindow,
      restoreWindow,
      focusWindow,
      refreshWindow,
      resetWindow,
      goBack,
      goForward,
      toggleTaskbarWindow,
      syncFromBrowser,
      showDesktop,
      cycleWindows,
    }),
    [
      closeWindow,
      cycleWindows,
      focusWindow,
      goBack,
      goForward,
      minimizeWindow,
      navigateWindow,
      openApp,
      refreshWindow,
      resetWindow,
      restoreWindow,
      showDesktop,
      syncFromBrowser,
      toggleTaskbarWindow,
    ],
  );

  return (
    <DesktopLauncherContext.Provider value={launcher}>
      {children}
      <WindowLimitDialog
        request={limitRequest}
        onCancel={cancelLimit}
        onCloseWindow={handleLimitClose}
      />
      <RouteNotFoundDialog route={unknownRoute} onGoHome={goHomeFromUnknownRoute} />
    </DesktopLauncherContext.Provider>
  );
}

export function useDesktopLauncher(): DesktopLauncher {
  const context = useContext(DesktopLauncherContext);
  if (!context) {
    throw new Error("useDesktopLauncher must be used inside DesktopLauncherProvider.");
  }
  return context;
}
