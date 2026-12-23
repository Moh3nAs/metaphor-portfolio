"use client";

import { useEffect } from "react";
import { OSWindow } from "@/os/window-manager/OSWindow";
import { useWindowStore } from "@/os/window-manager/windowStore";

/**
 * Renders all open windows in their stored stacking order and recovers focus
 * when the active window closes and focus would otherwise fall back to body.
 */
export function WindowLayer() {
  const stack = useWindowStore((state) => state.stack);
  const activeId = useWindowStore((state) => state.activeId);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const activeElement = document.activeElement;
      const focusLost = !activeElement || activeElement === document.body;
      if (!focusLost) return;
      if (activeId) {
        const activeWindow = document.querySelector<HTMLElement>(
          `[data-window-id="${activeId.replace(/"/g, '\\"')}"]`,
        );
        activeWindow?.focus({ preventScroll: true });
      } else {
        document.querySelector<HTMLElement>("[data-desktop-surface]")?.focus({ preventScroll: true });
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [activeId]);

  return (
    <div className="window-layer">
      {stack.map((windowId) => (
        <OSWindow key={windowId} windowId={windowId} />
      ))}
    </div>
  );
}
