import { useSyncExternalStore } from "react";

export const DESKTOP_TIP_STORAGE_KEY = "mohsen-os:mobile-desktop-tip:v1";
const DISMISSED_VALUE = "dismissed";
const CHANGE_EVENT = "mohsen-os:desktop-tip-change";

function readDismissed(): boolean {
  try {
    const raw = window.localStorage.getItem(DESKTOP_TIP_STORAGE_KEY);
    if (raw === null) return false;
    if (raw === DISMISSED_VALUE) return true;
    console.warn(`[mobile] Ignoring unexpected desktop tip preference "${raw}".`);
  } catch (error) {
    // Without working storage the tip cannot be remembered; stay quiet rather
    // than showing the same notice on every page load.
    console.warn("[mobile] Could not read the desktop tip preference.", error);
    return true;
  }
  return false;
}

function getVisibleSnapshot(): boolean {
  return !readDismissed();
}

function getServerSnapshot(): boolean {
  // The tip is a browser-only enhancement: render nothing during SSR and let
  // React show it after hydration if it has not been dismissed yet.
  return false;
}

function subscribe(callback: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

/**
 * Remembers whether the mobile visitor dismissed the "best experienced on
 * desktop" tip. Returns false when saved, so the caller can keep the notice
 * visible instead of pretending the choice was stored.
 */
export function dismissDesktopTip(): boolean {
  try {
    window.localStorage.setItem(DESKTOP_TIP_STORAGE_KEY, DISMISSED_VALUE);
  } catch (error) {
    console.warn("[mobile] Could not save the desktop tip preference.", error);
    return false;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
  return true;
}

export function useDesktopTipVisible(): boolean {
  return useSyncExternalStore(subscribe, getVisibleSnapshot, getServerSnapshot);
}
