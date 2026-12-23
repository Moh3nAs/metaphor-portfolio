"use client";

import { SearchX } from "lucide-react";
import { RetroDialog } from "@/components/dialogs/RetroDialog";
import { RetroButton } from "@/components/ui/RetroControls";

export interface RouteNotFoundDialogProps {
  route: string | null;
  onGoHome: () => void;
}

/**
 * Shown when the browser URL does not belong to any registered application.
 * Mirrors the classic "Windows cannot find …" message while still offering a
 * real way back to the desktop.
 */
export function RouteNotFoundDialog({ route, onGoHome }: RouteNotFoundDialogProps) {
  return (
    <RetroDialog
      open={route !== null}
      title="Mohsen OS 98"
      onClose={onGoHome}
      width={470}
      icon={<SearchX size={15} aria-hidden="true" />}
      footer={
        <RetroButton onClick={onGoHome} data-autofocus>
          Go to desktop
        </RetroButton>
      }
    >
      {route ? (
        <div className="space-y-3 text-sm">
          <p>
            Windows cannot find <strong className="break-all font-mono">{route}</strong>.
          </p>
          <p className="text-win-muted">
            That address is not an application in Mohsen OS 98. Check the spelling, or go back to
            the desktop and open an app from the Start menu.
          </p>
        </div>
      ) : null}
    </RetroDialog>
  );
}
