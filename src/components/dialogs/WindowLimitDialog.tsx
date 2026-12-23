"use client";

import { AlertTriangle } from "lucide-react";
import { getAppMeta } from "@/os/application-registry/metadata";
import { useWindowStore } from "@/os/window-manager/windowStore";
import type { AppId } from "@/types/app";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { RetroButton } from "@/components/ui/RetroControls";
import { RetroDialog } from "@/components/dialogs/RetroDialog";

export interface PendingWindowLimit {
  appId: AppId;
  limit: number;
}

export interface WindowLimitDialogProps {
  request: PendingWindowLimit | null;
  onCancel: () => void;
  onCloseWindow: (windowId: string) => void;
}

/**
 * Shown when opening an application would exceed the configured window limit.
 * The user must choose which existing window to close; nothing fails silently.
 */
export function WindowLimitDialog({ request, onCancel, onCloseWindow }: WindowLimitDialogProps) {
  const windows = useWindowStore((state) => state.windows);
  const openWindows = Object.values(windows).sort((a, b) => a.openedAt - b.openedAt);
  const targetName = request ? getAppMeta(request.appId).name : "";

  return (
    <RetroDialog
      open={request !== null}
      title="Window limit reached"
      onClose={onCancel}
      width={480}
      icon={<AlertTriangle size={15} aria-hidden="true" />}
      footer={
        <RetroButton onClick={onCancel} data-autofocus>
          Cancel
        </RetroButton>
      }
    >
      {request ? (
        <div className="space-y-3 text-sm">
          <p>
            You already have <strong>{openWindows.length}</strong> windows open, and the configured
            limit is <strong>{request.limit}</strong>. Close one window to open{" "}
            <strong>{targetName}</strong>.
          </p>
          <div className="retro-panel-inset max-h-56 space-y-1 overflow-y-auto p-2">
            {openWindows.map((window) => {
              const meta = getAppMeta(window.appId);
              return (
                <div
                  key={window.id}
                  className="flex items-center gap-2 bg-win-panel px-2 py-1 text-win-text"
                >
                  <PixelIcon name={meta.icon} size={18} />
                  <span className="min-w-0 flex-1 truncate text-xs font-bold">
                    {meta.name}
                    {window.minimized ? <span className="ms-1 font-normal opacity-75">(minimized)</span> : null}
                  </span>
                  <RetroButton
                    compact
                    tone="danger"
                    onClick={() => onCloseWindow(window.id)}
                    aria-label={`Close ${meta.name} and open ${targetName}`}
                  >
                    Close &amp; open
                  </RetroButton>
                </div>
              );
            })}
          </div>
          <p className="text-xs text-win-muted">
            Tip: you can raise the window limit in Control Panel → Window behavior.
          </p>
        </div>
      ) : null}
    </RetroDialog>
  );
}
