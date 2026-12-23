"use client";

import { X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { cx } from "@/lib/cx";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

export interface RetroDialogProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  /** When false the dialog cannot be dismissed with Escape, backdrop or X. */
  dismissible?: boolean;
  width?: number;
  className?: string;
  /** Optional icon rendered at the start of the title bar. */
  icon?: ReactNode;
}

/**
 * Accessible modal dialog: portal-rendered, labelled by its title, traps Tab
 * focus, closes on Escape when dismissible, and restores focus on unmount.
 */
export function RetroDialog({
  open,
  title,
  onClose,
  children,
  footer,
  dismissible = true,
  width = 460,
  className,
  icon,
}: RetroDialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  const requestClose = useCallback(() => {
    if (dismissible) onClose();
  }, [dismissible, onClose]);

  useEffect(() => {
    if (!open) return;
    restoreFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = dialogRef.current;
    if (!dialog) return;

    const focusFirst = () => {
      const focusable = dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      const preferred = dialog.querySelector<HTMLElement>("[data-autofocus]");
      (preferred ?? focusable[0] ?? dialog).focus();
    };
    focusFirst();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        requestClose();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (element) => element.getClientRects().length > 0,
      );
      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
      const previous = restoreFocusRef.current;
      if (previous && previous.isConnected) previous.focus();
    };
  }, [open, requestClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="os-dialog-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cx("retro-dialog", className)}
        style={{ width: `min(100%, ${width}px)` }}
      >
        <div className="retro-dialog__titlebar">
          <span id={titleId} className="flex min-w-0 items-center gap-2">
            {icon}
            <span className="truncate">{title}</span>
          </span>
          {dismissible ? (
            <button
              type="button"
              className="window-control window-control--close"
              aria-label="Close dialog"
              onClick={requestClose}
            >
              <X size={11} strokeWidth={3} aria-hidden="true" />
            </button>
          ) : null}
        </div>
        <div className="retro-dialog__body">{children}</div>
        {footer ? <div className="retro-dialog__footer">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  );
}
