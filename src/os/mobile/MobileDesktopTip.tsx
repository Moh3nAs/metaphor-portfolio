"use client";

import { Monitor, X } from "lucide-react";
import { dismissDesktopTip, useDesktopTipVisible } from "@/features/mobile/desktop-tip";

/**
 * Mobile-only notice telling visitors the portfolio is best experienced on a
 * desktop. It sits in the shell flow (never on top of app controls), stays
 * until dismissed, and remembers the dismissal in localStorage.
 */
export function MobileDesktopTip() {
  const visible = useDesktopTipVisible();
  if (!visible) return null;

  return (
    <aside className="mobile-desktop-tip" aria-label="Desktop experience tip">
      <Monitor size={18} aria-hidden="true" className="shrink-0" />
      <p>
        <strong>Best experienced on desktop:</strong> the full Mohsen OS 98 desktop needs a mouse,
        keyboard and a bigger screen. This touch edition keeps every app available.
      </p>
      <button
        type="button"
        className="mobile-desktop-tip__dismiss"
        aria-label="Dismiss desktop tip"
        onClick={() => {
          dismissDesktopTip();
        }}
      >
        <X size={16} strokeWidth={3} aria-hidden="true" />
      </button>
    </aside>
  );
}
