"use client";

import { X } from "lucide-react";
import { useCallback, useEffect } from "react";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { unlockEasterEgg } from "@/features/easter-eggs/unlock";
import { getClippyTiming, selectClippyMessage } from "@/features/clippy/engine";
import { useWindowStore } from "@/os/window-manager/windowStore";
import { useClippyStore } from "@/stores/clippyStore";
import type { ClippyContext } from "@/content/clippy/messages";

const BUBBLE_VISIBLE_MS = 10_000;
const CLICKS_FOR_FAN_EGG = 5;

const CONTEXT_NAMES: Record<ClippyContext, string> = {
  desktop: "the desktop",
  "my-computer": "My Computer",
  about: "About Me",
  experience: "Experience",
  projects: "Projects",
  skills: "Skills",
  resume: "Resume",
  contact: "Contact",
  "control-panel": "Control Panel",
  notepad: "Notepad",
  terminal: "Terminal",
  paint: "Paint",
  help: "Help",
  "recycle-bin": "Recycle Bin",
  secret: "the Secret room",
  minesweeper: "Minesweeper",
  snake: "Snake",
};

/**
 * Clippy — the non-intrusive retro assistant. Messages are chosen locally from
 * content files based on the active application. It never blocks interaction,
 * auto-hides its bubble, respects the enabled/frequency settings and unlocks a
 * small easter egg for persistent clickers.
 */
export function Clippy({ variant = "desktop" }: { variant?: "desktop" | "mobile" }) {
  const enabled = useClippyStore((state) => state.enabled);
  const frequency = useClippyStore((state) => state.frequency);
  const bubble = useClippyStore((state) => state.bubble);
  const activeAppId = useWindowStore((state) =>
    state.activeId ? (state.windows[state.activeId]?.appId ?? null) : null,
  );
  const context: ClippyContext = activeAppId ?? "desktop";

  // Schedule one contextual message per context/frequency/enabled change.
  useEffect(() => {
    if (!enabled) return;
    const state = useClippyStore.getState();
    const timing = getClippyTiming(state.frequency, state.lastDismissedAt);
    const delay = timing.delayMs + timing.cooldownRemainingMs;
    const timer = window.setTimeout(() => {
      const latest = useClippyStore.getState();
      if (!latest.enabled) return;
      const message = selectClippyMessage({
        context,
        trigger: "context",
        frequency: latest.frequency,
        recentIds: latest.recentIds,
      });
      if (message) latest.showMessage(message);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [enabled, context, frequency]);

  // Auto-hide the bubble so it never lingers over the workspace.
  const bubbleShownAt = bubble?.shownAt ?? null;
  useEffect(() => {
    if (bubbleShownAt === null) return;
    const timer = window.setTimeout(() => {
      useClippyStore.getState().hideBubble();
    }, BUBBLE_VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [bubbleShownAt]);

  const handleClick = useCallback(() => {
    const state = useClippyStore.getState();
    if (!state.enabled) return;
    const clickCount = state.incrementClickCount();
    const latest = useClippyStore.getState();
    const message = selectClippyMessage({
      context,
      trigger: "click",
      frequency: latest.frequency,
      recentIds: latest.recentIds,
    });
    if (message) latest.showMessage(message);
    if (clickCount >= CLICKS_FOR_FAN_EGG) {
      unlockEasterEgg("clippy-fan");
    }
  }, [context]);

  if (!enabled) return null;

  const bubbleClass = variant === "desktop" ? "clippy__bubble" : "mobile-clippy__bubble";
  const buttonClass = variant === "desktop" ? "clippy__button" : "mobile-clippy__button";

  return (
    <div className={variant === "desktop" ? "clippy" : "mobile-clippy"}>
      {bubble ? (
        <div className={bubbleClass} role="status" aria-live="polite">
          <span className="clippy__bubble-title">CLIPPY SUGGESTS</span>
          <p>{bubble.text}</p>
          <button
            type="button"
            className="clippy__dismiss"
            aria-label="Dismiss Clippy tip"
            onClick={() => useClippyStore.getState().dismissBubble()}
          >
            <X size={12} strokeWidth={3} aria-hidden="true" />
          </button>
        </div>
      ) : null}
      <button
        type="button"
        className={buttonClass}
        aria-label={`Clippy assistant on ${CONTEXT_NAMES[context]}. Click for a tip.`}
        title="Clippy — click for a tip"
        onClick={handleClick}
      >
        <PixelIcon name="clippy" size={variant === "desktop" ? 60 : 42} className="clippy__mascot" />
      </button>
    </div>
  );
}
