"use client";

import {
  ArrowLeft,
  ArrowRight,
  Copy,
  Lock,
  Minus,
  RotateCw,
  Square,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { AppErrorBoundary } from "@/components/errors/AppErrorBoundary";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { getAppMeta } from "@/os/application-registry/metadata";
import { appComponents } from "@/os/application-registry/registry";
import { useDesktopLauncher } from "@/os/desktop/DesktopLauncherContext";
import { AppRuntimeProvider, type AppRuntime } from "@/os/runtime/AppRuntimeContext";
import { dispatchAppReset } from "@/os/runtime/useAppReset";
import {
  currentPathOf,
  useWindowStore,
  type WindowInstance,
} from "@/os/window-manager/windowStore";
import type { PixelBounds } from "@/types/app";

const WINDOW_Z_BASE = 100;
const KEYBOARD_MOVE_STEP = 16;

type ResizeDirection = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";
const RESIZE_HANDLES: ResizeDirection[] = ["n", "s", "e", "w", "ne", "nw", "se", "sw"];

interface PointerSession {
  pointerId: number;
  startX: number;
  startY: number;
  startBounds: PixelBounds;
}

interface ResizeSession extends PointerSession {
  direction: ResizeDirection;
}

function collectPointer(target: Element, pointerId: number): boolean {
  try {
    target.setPointerCapture(pointerId);
    return true;
  } catch (error) {
    console.warn("[window] Pointer capture is unavailable; drag cancelled.", error);
    return false;
  }
}

function releasePointer(target: Element, pointerId: number): void {
  if (!(target instanceof Element)) return;
  try {
    if (target.hasPointerCapture(pointerId)) target.releasePointerCapture(pointerId);
  } catch (error) {
    console.warn("[window] Could not release pointer capture.", error);
  }
}

function applyResize(
  direction: ResizeDirection,
  start: PixelBounds,
  dx: number,
  dy: number,
): PixelBounds {
  let { x, y, width, height } = start;
  if (direction.includes("e")) width = start.width + dx;
  if (direction.includes("w")) {
    width = start.width - dx;
    x = start.x + dx;
  }
  if (direction.includes("s")) height = start.height + dy;
  if (direction.includes("n")) {
    height = start.height - dy;
    y = start.y + dy;
  }
  return { x, y, width, height };
}

function moveOrResizeWithKeyboard(
  event: KeyboardEvent<HTMLDivElement>,
  windowInstance: WindowInstance,
  applyBounds: (bounds: PixelBounds) => void,
  toggleMaximize: () => void,
): void {
  // Only handle keys aimed at the title bar itself, so window-control buttons keep Enter/Space.
  if (event.target !== event.currentTarget) return;
  if (event.key === "Enter" && !event.ctrlKey && !event.altKey && !event.shiftKey && !event.metaKey) {
    event.preventDefault();
    toggleMaximize();
    return;
  }
  const arrowKeys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
  if (
    !arrowKeys.includes(event.key) ||
    event.ctrlKey ||
    event.altKey ||
    event.metaKey
  ) {
    return;
  }
  if (windowInstance.maximized) return;

  event.preventDefault();
  const bounds = windowInstance.bounds;
  const step = KEYBOARD_MOVE_STEP;
  if (event.shiftKey) {
    const next = { ...bounds };
    if (event.key === "ArrowRight") next.width += step;
    if (event.key === "ArrowLeft") next.width -= step;
    if (event.key === "ArrowDown") next.height += step;
    if (event.key === "ArrowUp") next.height -= step;
    applyBounds(next);
    return;
  }
  const next = { ...bounds };
  if (event.key === "ArrowLeft") next.x -= step;
  if (event.key === "ArrowRight") next.x += step;
  if (event.key === "ArrowUp") next.y -= step;
  if (event.key === "ArrowDown") next.y += step;
  applyBounds(next);
}

/**
 * Shared window chrome used by every application: title bar, window controls,
 * navigation toolbar, drag/resize handles, focus behavior and app runtime.
 */
export function OSWindow({ windowId }: { windowId: string }) {
  const windowInstance = useWindowStore((state) => state.windows[windowId]);
  const stack = useWindowStore((state) => state.stack);
  const activeId = useWindowStore((state) => state.activeId);
  const launcher = useDesktopLauncher();
  const titleId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<PointerSession | null>(null);
  const resizeRef = useRef<ResizeSession | null>(null);
  const wasActiveRef = useRef(false);
  const previousResetRef = useRef<number | null>(null);

  const appId = windowInstance?.appId;
  const meta = useMemo(() => (appId ? getAppMeta(appId) : null), [appId]);
  const currentPath = windowInstance ? currentPathOf(windowInstance) : "/";
  const isActive = Boolean(windowInstance && activeId === windowId && !windowInstance.minimized);
  const zIndex = WINDOW_Z_BASE + Math.max(0, stack.indexOf(windowId));

  // Move focus into a newly activated window when focus was outside all windows
  // (for example after opening it from the desktop, taskbar or Start menu).
  useEffect(() => {
    if (!windowInstance) return;
    if (isActive && !wasActiveRef.current) {
      const activeElement = document.activeElement;
      const insideWindow = activeElement instanceof Element && activeElement.closest(".os-window");
      const insideModal = activeElement instanceof Element && activeElement.closest("[role='dialog']");
      if (!insideWindow && !insideModal) {
        rootRef.current?.focus({ preventScroll: true });
      }
    }
    wasActiveRef.current = isActive;
  }, [isActive, windowInstance]);

  // Reset token changes whenever the central Ctrl+Shift+Backspace reset shortcut fires
  // for this window; emit a scoped event so supporting apps reset.
  useEffect(() => {
    if (!windowInstance) return;
    if (previousResetRef.current === null) {
      previousResetRef.current = windowInstance.resetToken;
      return;
    }
    if (previousResetRef.current !== windowInstance.resetToken) {
      previousResetRef.current = windowInstance.resetToken;
      dispatchAppReset(windowInstance.appId);
    }
  }, [windowInstance]);

  const runtime = useMemo<AppRuntime>(() => {
    return {
      mode: "desktop",
      windowId,
      currentPath,
      navigate: (path, options) => launcher.navigateWindow(windowId, path, options),
      openApp: (nextAppId, path) => launcher.openApp(nextAppId, path),
      goBack: () => launcher.goBack(windowId),
      goForward: () => launcher.goForward(windowId),
      refresh: () => launcher.refreshWindow(windowId),
      reset: () => launcher.resetWindow(windowId),
    };
  }, [currentPath, launcher, windowId]);

  const handleTitlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!windowInstance || event.button !== 0 || windowInstance.maximized) return;
      if (event.target instanceof Element && event.target.closest("button")) return;
      if (!collectPointer(event.currentTarget, event.pointerId)) return;
      dragRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startBounds: { ...windowInstance.bounds },
      };
      event.preventDefault();
    },
    [windowInstance],
  );

  const handleTitlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const session = dragRef.current;
      if (!session || session.pointerId !== event.pointerId) return;
      const dx = event.clientX - session.startX;
      const dy = event.clientY - session.startY;
      useWindowStore.getState().setBounds(windowId, {
        ...session.startBounds,
        x: session.startBounds.x + dx,
        y: session.startBounds.y + dy,
      });
    },
    [windowId],
  );

  const endTitleDrag = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const session = dragRef.current;
    if (!session || session.pointerId !== event.pointerId) return;
    releasePointer(event.currentTarget, event.pointerId);
    dragRef.current = null;
  }, []);

  const startResize = useCallback(
    (direction: ResizeDirection, event: ReactPointerEvent<HTMLDivElement>) => {
      if (!windowInstance || event.button !== 0 || windowInstance.maximized) return;
      event.stopPropagation();
      event.preventDefault();
      if (!collectPointer(event.currentTarget, event.pointerId)) return;
      resizeRef.current = {
        pointerId: event.pointerId,
        direction,
        startX: event.clientX,
        startY: event.clientY,
        startBounds: { ...windowInstance.bounds },
      };
    },
    [windowInstance],
  );

  const handleResizeMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const session = resizeRef.current;
      if (!session || session.pointerId !== event.pointerId) return;
      const dx = event.clientX - session.startX;
      const dy = event.clientY - session.startY;
      useWindowStore
        .getState()
        .setBounds(windowId, applyResize(session.direction, session.startBounds, dx, dy));
    },
    [windowId],
  );

  const endResize = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const session = resizeRef.current;
    if (!session || session.pointerId !== event.pointerId) return;
    releasePointer(event.currentTarget, event.pointerId);
    resizeRef.current = null;
  }, []);

  if (!windowInstance || !meta) return null;

  const AppComponent = appComponents[meta.id];
  const canGoBack = windowInstance.historyIndex > 0;
  const canGoForward = windowInstance.historyIndex < windowInstance.history.length - 1;
  const showResizeHandles = meta.resizable && !windowInstance.maximized;

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      tabIndex={-1}
      className="os-window"
      data-window-id={windowInstance.id}
      data-window-root="true"
      data-active={isActive}
      data-maximized={windowInstance.maximized}
      data-opening="true"
      hidden={windowInstance.minimized}
      style={{
        left: windowInstance.bounds.x,
        top: windowInstance.bounds.y,
        width: windowInstance.bounds.width,
        height: windowInstance.bounds.height,
        zIndex,
      }}
      onPointerDownCapture={() => {
        if (activeId !== windowId) launcher.focusWindow(windowId);
      }}
    >
      <div
        className="window-titlebar"
        data-active={isActive}
        role="presentation"
        tabIndex={0}
        aria-label={`${meta.name} title bar. Drag to move; use the arrow keys to move, Shift plus arrow keys to resize, or Enter to maximize or restore.`}
        onPointerDown={handleTitlePointerDown}
        onPointerMove={handleTitlePointerMove}
        onPointerUp={endTitleDrag}
        onPointerCancel={endTitleDrag}
        onDoubleClick={(event) => {
          if (!meta.resizable) return;
          if (event.target instanceof Element && event.target.closest("button")) return;
          useWindowStore.getState().toggleMaximize(windowId);
        }}
        onKeyDown={(event) =>
          moveOrResizeWithKeyboard(
            event,
            windowInstance,
            (bounds) => useWindowStore.getState().setBounds(windowId, bounds),
            () => {
              if (meta.resizable) useWindowStore.getState().toggleMaximize(windowId);
            },
          )
        }
      >
        <PixelIcon name={meta.icon} size={16} />
        <span id={titleId} className="window-titlebar__title">
          {meta.name}
        </span>
        <div className="window-controls">
          <button
            type="button"
            className="window-control"
            aria-label={`Minimize ${meta.name}`}
            onClick={(event) => {
              event.stopPropagation();
              launcher.minimizeWindow(windowId);
            }}
          >
            <Minus size={12} strokeWidth={3} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="window-control"
            aria-label={windowInstance.maximized ? `Restore ${meta.name}` : `Maximize ${meta.name}`}
            aria-pressed={windowInstance.maximized}
            disabled={!meta.resizable}
            onClick={(event) => {
              event.stopPropagation();
              useWindowStore.getState().toggleMaximize(windowId);
            }}
          >
            {windowInstance.maximized ? (
              <Copy size={11} strokeWidth={2.5} aria-hidden="true" />
            ) : (
              <Square size={10} strokeWidth={2.5} aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            className="window-control window-control--close"
            aria-label={`Close ${meta.name}`}
            onClick={(event) => {
              event.stopPropagation();
              launcher.closeWindow(windowId);
            }}
          >
            <X size={11} strokeWidth={3} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="window-toolbar" role="toolbar" aria-label={`${meta.name} navigation`}>
        <button
          type="button"
          className="retro-icon-btn"
          aria-label={`Back in ${meta.name}`}
          title="Back"
          disabled={!canGoBack}
          onClick={() => launcher.goBack(windowId)}
        >
          <ArrowLeft size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="retro-icon-btn"
          aria-label={`Forward in ${meta.name}`}
          title="Forward"
          disabled={!canGoForward}
          onClick={() => launcher.goForward(windowId)}
        >
          <ArrowRight size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="retro-icon-btn"
          aria-label={`Refresh ${meta.name}`}
          title="Refresh (Ctrl+R)"
          onClick={() => launcher.refreshWindow(windowId)}
        >
          <RotateCw size={14} aria-hidden="true" />
        </button>
        <div className="window-address">
          <Lock size={11} className="shrink-0 opacity-70" aria-hidden="true" />
          <span className="truncate" aria-label={`Address: ${currentPath}`}>
            {currentPath}
          </span>
        </div>
      </div>

      <div className="window-content">
        <div className="h-full w-full">
          <AppRuntimeProvider runtime={runtime}>
            <AppErrorBoundary
              key={windowInstance.refreshToken}
              appName={meta.name}
              onRetry={() => launcher.refreshWindow(windowId)}
            >
              <AppComponent />
            </AppErrorBoundary>
          </AppRuntimeProvider>
        </div>
      </div>

      {showResizeHandles
        ? RESIZE_HANDLES.map((direction) => (
            <div
              key={direction}
              className={`resize-handle resize-handle--${direction}`}
              aria-hidden="true"
              onPointerDown={(event) => startResize(direction, event)}
              onPointerMove={handleResizeMove}
              onPointerUp={endResize}
              onPointerCancel={endResize}
            />
          ))
        : null}
    </div>
  );
}
