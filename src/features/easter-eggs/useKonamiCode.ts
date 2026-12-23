"use client";

import { useEffect, useRef } from "react";
import { KONAMI_SEQUENCE } from "@/content/easter-eggs/registry";
import { isEditableTarget } from "@/os/shortcuts/useGlobalShortcuts";

/**
 * Listens for the Konami code anywhere outside text inputs. The callback fires
 * once per complete sequence; progress resets after a match or mismatch.
 */
export function useKonamiCode(onUnlock: () => void): void {
  const callbackRef = useRef(onUnlock);

  useEffect(() => {
    callbackRef.current = onUnlock;
  }, [onUnlock]);

  useEffect(() => {
    let progress = 0;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (isEditableTarget(event.target)) return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      const expected = KONAMI_SEQUENCE[progress];
      if (key === expected) {
        progress += 1;
        if (progress === KONAMI_SEQUENCE.length) {
          progress = 0;
          callbackRef.current();
        }
        return;
      }
      progress = key === KONAMI_SEQUENCE[0] ? 1 : 0;
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);
}
