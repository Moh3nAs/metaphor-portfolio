"use client";

import { useEffect, useRef } from "react";
import type { AppId } from "@/types/app";

export interface GlobalShortcutActions {
  openHelp: () => void;
  toggleStartMenu: () => void;
  openSearch: () => void;
  cycleWindows: (reverse: boolean) => void;
  closeActiveWindow: () => void;
  resetActiveWindow: () => void;
  openApp: (appId: AppId) => void;
  /** Called whenever a global shortcut is handled, so UI can play feedback. */
  onHandled?: (shortcutId: string) => void;
}

/** True when the event target is a text-entry control that owns its keys. */
export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag !== "INPUT") return false;
  const type = (target as HTMLInputElement).type;
  return !["button", "checkbox", "color", "file", "radio", "range", "reset", "submit"].includes(type);
}

/**
 * Registers the single global keydown listener that powers every OS-level
 * shortcut. Dialogs and menus handle their own keys first and stop propagation
 * where appropriate; this listener ignores events from editable controls.
 */
export function useGlobalShortcuts(actions: GlobalShortcutActions): void {
  const actionsRef = useRef(actions);

  useEffect(() => {
    actionsRef.current = actions;
  }, [actions]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const current = actionsRef.current;
      const editable = isEditableTarget(event.target);
      const key = event.key;
      const lower = key.length === 1 ? key.toLowerCase() : key;

      if (key === "F1") {
        event.preventDefault();
        current.openHelp();
        current.onHandled?.("help");
        return;
      }
      if (editable) return;

      // Browser- and OS-safe window combinations. Ctrl+Esc, Alt+Tab and Alt+F4
      // are reserved by Windows/Chrome and never reach a web page reliably.
      if (event.ctrlKey && event.shiftKey && !event.altKey) {
        if (lower === "s") {
          event.preventDefault();
          current.toggleStartMenu();
          current.onHandled?.("start-menu");
          return;
        }
        if (lower === "f") {
          event.preventDefault();
          current.openSearch();
          current.onHandled?.("search");
          return;
        }
        if (lower === "x") {
          event.preventDefault();
          current.closeActiveWindow();
          current.onHandled?.("close-window");
          return;
        }
        if (key === "Backspace") {
          event.preventDefault();
          current.resetActiveWindow();
          current.onHandled?.("reset-app");
          return;
        }
      }

      if (
        key === "F6" &&
        !event.ctrlKey &&
        !event.altKey &&
        !event.metaKey
      ) {
        event.preventDefault();
        current.cycleWindows(event.shiftKey);
        current.onHandled?.(event.shiftKey ? "previous-window" : "next-window");
        return;
      }

      if (event.ctrlKey && event.altKey && !event.shiftKey) {
        const appShortcuts: Record<string, AppId> = {
          n: "notepad",
          t: "terminal",
          p: "paint",
          c: "control-panel",
        };
        const appId = appShortcuts[lower];
        if (appId) {
          event.preventDefault();
          current.openApp(appId);
          current.onHandled?.(`open-${appId}`);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);
}
