"use client";

import { Power, RotateCw } from "lucide-react";
import { RetroDialog } from "@/components/dialogs/RetroDialog";
import { RetroButton } from "@/components/ui/RetroControls";

export interface ShutdownDialogProps {
  open: boolean;
  onCancel: () => void;
  onShutdown: () => void;
  onRestart: () => void;
}

/** "Shut Down Windows"-style dialog offering real restart and power-off actions. */
export function ShutdownDialog({ open, onCancel, onShutdown, onRestart }: ShutdownDialogProps) {
  return (
    <RetroDialog
      open={open}
      title="Shut Down Mohsen OS 98"
      onClose={onCancel}
      width={430}
      icon={<Power size={14} aria-hidden="true" />}
      footer={
        <>
          <RetroButton onClick={onShutdown} tone="danger">
            <Power size={14} aria-hidden="true" />
            Shut down
          </RetroButton>
          <RetroButton onClick={onRestart}>
            <RotateCw size={14} aria-hidden="true" />
            Restart
          </RetroButton>
          <RetroButton onClick={onCancel} data-autofocus>
            Cancel
          </RetroButton>
        </>
      }
    >
      <div className="space-y-3 text-sm">
        <p className="font-bold">What do you want the computer to do?</p>
        <ul className="list-disc space-y-1.5 ps-5 text-win-muted">
          <li>
            <strong className="text-win-text">Shut down</strong> closes all windows and shows the
            classic “safe to turn off” screen. Your notes, settings and Paint drawing stay saved.
          </li>
          <li>
            <strong className="text-win-text">Restart</strong> closes all windows and replays the
            boot sequence.
          </li>
        </ul>
      </div>
    </RetroDialog>
  );
}
