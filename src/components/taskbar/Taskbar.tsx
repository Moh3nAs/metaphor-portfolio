"use client";

import { Monitor, Volume2, VolumeX } from "lucide-react";
import { useClock } from "@/hooks/useClock";
import { getAppMeta } from "@/os/application-registry/metadata";
import { useDesktopLauncher } from "@/os/desktop/DesktopLauncherContext";
import { useWindowStore } from "@/os/window-manager/windowStore";
import { useClippyStore } from "@/stores/clippyStore";
import { useSettingsStore } from "@/stores/settingsStore";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { cx } from "@/lib/cx";

export interface TaskbarProps {
  startOpen: boolean;
  onToggleStart: () => void;
}

/**
 * Desktop taskbar: Start button, one button per open window (click to
 * focus/minimize, matching classic behaviour) and a system tray with real
 * Clippy, sound and show-desktop controls plus a live clock.
 */
export function Taskbar({ startOpen, onToggleStart }: TaskbarProps) {
  const launcher = useDesktopLauncher();
  const stack = useWindowStore((state) => state.stack);
  const windows = useWindowStore((state) => state.windows);
  const activeId = useWindowStore((state) => state.activeId);
  const clippyEnabled = useClippyStore((state) => state.enabled);
  const setClippyEnabled = useClippyStore((state) => state.setEnabled);
  const soundEnabled = useSettingsStore((state) => state.soundEnabled);
  const setSoundEnabled = useSettingsStore((state) => state.setSoundEnabled);
  const now = useClock();

  const timeLabel = now
    ? now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false })
    : "--:--";
  const dateLabel = now
    ? now.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })
    : "";

  const clippyLabel = clippyEnabled
    ? "Clippy assistant is on. Click to turn it off."
    : "Clippy assistant is off. Click to turn it on.";

  return (
    <div className="taskbar" role="toolbar" aria-label="Taskbar">
      <button
        type="button"
        className="start-button"
        aria-haspopup="menu"
        aria-expanded={startOpen}
        aria-controls="start-menu"
        data-open={startOpen}
        data-start-button
        onClick={onToggleStart}
      >
        <span className="start-logo" aria-hidden="true">
          <span style={{ background: "#f25022" }} />
          <span style={{ background: "#7fba00" }} />
          <span style={{ background: "#00a4ef" }} />
          <span style={{ background: "#ffb900" }} />
        </span>
        <span>Start</span>
      </button>
      <span className="taskbar__divider" aria-hidden="true" />
      <div className="taskbar__buttons" role="group" aria-label="Open windows">
        {stack.map((windowId) => {
          const windowInstance = windows[windowId];
          if (!windowInstance) return null;
          const meta = getAppMeta(windowInstance.appId);
          const isActive = activeId === windowId && !windowInstance.minimized;
          return (
            <button
              key={windowId}
              type="button"
              className="taskbar-button"
              data-active={isActive}
              data-minimized={windowInstance.minimized}
              aria-pressed={isActive}
              title={`${meta.name} — ${meta.description}`}
              aria-label={`${meta.name}${windowInstance.minimized ? " (minimized)" : isActive ? " (active)" : ""}`}
              onClick={() => launcher.toggleTaskbarWindow(windowId)}
            >
              <PixelIcon name={meta.icon} size={18} />
              <span className="taskbar-button__label">{meta.shortName}</span>
            </button>
          );
        })}
      </div>
      <div className="taskbar__tray" role="group" aria-label="System tray">
        <button
          type="button"
          className="taskbar__tray-btn"
          aria-pressed={clippyEnabled}
          aria-label={clippyLabel}
          title={clippyLabel}
          onClick={() => setClippyEnabled(!clippyEnabled)}
        >
          <PixelIcon name="clippy" size={20} className={cx(!clippyEnabled && "opacity-45 grayscale")} />
        </button>
        <button
          type="button"
          className="taskbar__tray-btn"
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? "System sounds are on. Click to mute." : "System sounds are muted. Click to unmute."}
          title={soundEnabled ? "System sounds: on" : "System sounds: off"}
          onClick={() => setSoundEnabled(!soundEnabled)}
        >
          {soundEnabled ? (
            <Volume2 size={16} aria-hidden="true" />
          ) : (
            <VolumeX size={16} aria-hidden="true" />
          )}
        </button>
        <span
          className="taskbar__clock"
          title={dateLabel || undefined}
          aria-label={now ? `${dateLabel}, ${timeLabel}` : "Clock loading"}
        >
          {timeLabel}
        </span>
        <button
          type="button"
          className="taskbar__tray-btn"
          aria-label="Show desktop (minimize all windows)"
          title="Show desktop"
          onClick={() => launcher.showDesktop()}
        >
          <Monitor size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
