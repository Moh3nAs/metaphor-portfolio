"use client";

import { useSyncExternalStore } from "react";

const COARSE_POINTER_QUERY = "(pointer: coarse)";

function supportsMatchMedia(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function";
}

function subscribe(onChange: () => void): () => void {
  if (!supportsMatchMedia()) return () => undefined;
  const media = window.matchMedia(COARSE_POINTER_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function getSnapshot(): boolean {
  if (!supportsMatchMedia()) return false;
  return window.matchMedia(COARSE_POINTER_QUERY).matches;
}

function getServerSnapshot(): boolean {
  return false;
}

/**
 * True when the primary input is touch (phones, tablets). Used to enlarge
 * grid cells and other precision targets for fingers instead of a mouse.
 */
export function usePointerCoarse(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
