"use client";

import { useWindowStore } from "@/os/window-manager/windowStore";

/**
 * Screen-reader-only live region that announces window lifecycle changes
 * (opened, focused, minimized, closed) produced by the window store.
 */
export function LiveAnnouncer() {
  const announcement = useWindowStore((state) => state.announcement);
  return (
    <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
      {announcement ? <span key={announcement.sequence}>{announcement.text}</span> : null}
    </div>
  );
}
