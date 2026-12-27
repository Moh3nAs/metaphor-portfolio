"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { PixelIcon } from "@/components/ui/PixelIcon";

const BOOT_LOG_LINES = [
  "Mohsen OS 98 BIOS v4.10 — checking memory: 640K OK",
  "Detecting hardware: CRT display, 2-button mouse, keyboard … OK",
  "Mounting C:\\MOHSEN\\PORTFOLIO … OK",
  "Starting window manager and taskbar … OK",
  "Loading Clippy (paperclip driver v1.0) … OK",
  "Ready.",
];

const POWER_STAGE_MS = 700;
const PROGRESS_TICK_MS = 70;
const PROGRESS_STEP = 5;
const LOG_LINES_PER_STEP = 14;
const COMPLETE_DELAY_MS = 280;

/** Static placeholder shown for the millisecond before the shell hydrates. */
export function BootPlaceholder() {
  return (
    <div className="boot-screen boot-screen--power boot-screen__scanlines" aria-hidden="true">
      <h1 className="boot-logo">
        Mohsen <span>OS 98</span>
      </h1>
    </div>
  );
}

/**
 * Full-screen boot sequence: a short power-on splash followed by a BIOS-style
 * loading window with a real progress bar and boot log. It always finishes on
 * its own, and the close (×) button lets visitors jump straight to the desktop.
 */
export function BootScreen({ onComplete }: { onComplete: () => void }) {
  const [stage, setStage] = useState<"power" | "loading">("power");
  const [progress, setProgress] = useState(0);
  const onCompleteRef = useRef(onComplete);
  const completedRef = useRef(false);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setStage("loading");
    }, POWER_STAGE_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (stage !== "loading") return;
    let finished = false;
    const interval = window.setInterval(() => {
      setProgress((current) => {
        const next = Math.min(100, current + PROGRESS_STEP);
        if (next >= 100 && !finished) {
          finished = true;
          window.clearInterval(interval);
          window.setTimeout(() => {
            if (completedRef.current) return;
            completedRef.current = true;
            onCompleteRef.current();
          }, COMPLETE_DELAY_MS);
        }
        return next;
      });
    }, PROGRESS_TICK_MS);
    return () => window.clearInterval(interval);
  }, [stage]);

  const skip = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  };

  const visibleLogLines = BOOT_LOG_LINES.slice(
    0,
    Math.min(BOOT_LOG_LINES.length, Math.floor(progress / LOG_LINES_PER_STEP) + (progress > 0 ? 1 : 0)),
  );

  if (stage === "power") {
    return (
      <div
        className="boot-screen boot-screen--power boot-screen__scanlines"
        role="dialog"
        aria-modal="true"
        aria-label="Starting Mohsen OS 98"
      >
        <p className="font-pixel text-xs tracking-widest text-white/70">MOHSEN ASLANI PRESENTS</p>
        <h1 className="boot-logo">
          Mohsen <span>OS 98</span>
        </h1>
        <p className="max-w-md font-pixel text-[11px] leading-relaxed text-white/75">
          A Windows 98-inspired portfolio operating system
        </p>
        <button
          type="button"
          className="boot-close boot-close--corner"
          aria-label="Skip intro"
          title="Skip intro"
          onClick={skip}
        >
          <X size={14} strokeWidth={3} aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div
      className="boot-screen boot-screen__scanlines"
      role="dialog"
      aria-modal="true"
      aria-label="Loading Mohsen OS 98"
    >
      <div className="boot-window">
        <div className="boot-window__titlebar">
          <span className="flex items-center gap-2">
            <span className="flex items-center gap-1.5">
              <PixelIcon name="my-computer" size={16} />
              Starting Mohsen OS 98
            </span>
          </span>
          <button
            type="button"
            className="boot-close"
            aria-label="Skip intro"
            title="Skip intro"
            onClick={skip}
          >
            <X size={12} strokeWidth={3} aria-hidden="true" />
          </button>
        </div>
        <div className="boot-window__body">
          <p className="text-sm">
            Please wait while your portfolio desktop is prepared. This only happens once — later
            visits boot straight to the desktop.
          </p>
          <div
            className="boot-progress mt-4"
            role="progressbar"
            aria-label="Startup progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
          >
            <div className="boot-progress__bar" style={{ width: `${progress}%` }}>
              {Array.from({ length: 60 }, (_, index) => (
                <span key={index} />
              ))}
            </div>
          </div>
          <div className="boot-log" aria-live="polite">
            {visibleLogLines.join("\n")}
            {"\n"}
            <span className="boot-cursor">_</span>
          </div>
        </div>
      </div>
    </div>
  );
}
