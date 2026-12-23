"use client";

import { Power, RotateCw } from "lucide-react";

export interface ShutdownScreenProps {
  onRestart: () => void;
  onPowerOn: () => void;
}

/** Classic "safe to turn off" screen with real restart and power-on actions. */
export function ShutdownScreen({ onRestart, onPowerOn }: ShutdownScreenProps) {
  return (
    <div
      className="shutdown-screen"
      role="dialog"
      aria-modal="true"
      aria-label="Mohsen OS 98 has shut down"
    >
      <h1 className="shutdown-screen__title">
        It&apos;s now safe to turn off your computer.
      </h1>
      <p className="max-w-md font-sans text-sm leading-relaxed text-white/75">
        Mohsen OS 98 has shut down all windows. If you still have more to explore, restart or power
        the machine back on.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" className="retro-btn" onClick={onPowerOn}>
          <Power size={14} aria-hidden="true" />
          Power on
        </button>
        <button type="button" className="retro-btn" onClick={onRestart} data-autofocus>
          <RotateCw size={14} aria-hidden="true" />
          Restart
        </button>
      </div>
    </div>
  );
}


