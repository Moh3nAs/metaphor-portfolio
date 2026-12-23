"use client";

import type { LucideIcon } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { cx } from "@/lib/cx";

export interface ContextMenuItem {
  id: string;
  label: string;
  icon?: LucideIcon;
  onSelect: () => void;
  disabled?: boolean;
  tone?: "default" | "danger";
  separatorBefore?: boolean;
}

export interface ContextMenuProps {
  x: number;
  y: number;
  items: ContextMenuItem[];
  onClose: () => void;
  ariaLabel: string;
}

const EDGE_MARGIN = 6;

/**
 * Desktop-style context menu. Opens at the pointer, clamps to the viewport,
 * supports ArrowUp/ArrowDown/Home/End/Escape/Tab and restores focus on close.
 */
export function ContextMenu({ x, y, items, onClose, ariaLabel }: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const [position, setPosition] = useState({ left: x, top: y });

  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    const rect = menu.getBoundingClientRect();
    const left = Math.max(EDGE_MARGIN, Math.min(x, window.innerWidth - rect.width - EDGE_MARGIN));
    const top = Math.max(EDGE_MARGIN, Math.min(y, window.innerHeight - rect.height - EDGE_MARGIN));
    setPosition({ left, top });
  }, [x, y, items.length]);

  useEffect(() => {
    restoreFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const menu = menuRef.current;
    const firstEnabled = menu?.querySelector<HTMLButtonElement>("button[role='menuitem']:not(:disabled)");
    firstEnabled?.focus();

    const handlePointerDown = (event: PointerEvent) => {
      if (menu && event.target instanceof Node && !menu.contains(event.target)) {
        onClose();
      }
    };
    document.addEventListener("pointerdown", handlePointerDown, true);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
      const previous = restoreFocusRef.current;
      if (previous && previous.isConnected) previous.focus();
    };
  }, [onClose]);

  const moveFocus = (direction: 1 | -1 | "first" | "last") => {
    const menu = menuRef.current;
    if (!menu) return;
    const buttons = Array.from(
      menu.querySelectorAll<HTMLButtonElement>("button[role='menuitem']:not(:disabled)"),
    );
    if (buttons.length === 0) return;
    const currentIndex = buttons.indexOf(document.activeElement as HTMLButtonElement);
    let nextIndex: number;
    if (direction === "first") nextIndex = 0;
    else if (direction === "last") nextIndex = buttons.length - 1;
    else nextIndex = (currentIndex + direction + buttons.length) % buttons.length;
    buttons[nextIndex]?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        moveFocus(1);
        break;
      case "ArrowUp":
        event.preventDefault();
        moveFocus(-1);
        break;
      case "Home":
        event.preventDefault();
        moveFocus("first");
        break;
      case "End":
        event.preventDefault();
        moveFocus("last");
        break;
      case "Escape":
      case "Tab":
        event.preventDefault();
        event.stopPropagation();
        onClose();
        break;
      default:
        break;
    }
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      aria-label={ariaLabel}
      className="context-menu"
      style={{ left: position.left, top: position.top }}
      onKeyDown={handleKeyDown}
      onContextMenu={(event) => event.preventDefault()}
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div key={item.id}>
            {item.separatorBefore ? <div role="separator" className="context-menu__separator" /> : null}
            <button
              type="button"
              role="menuitem"
              className={cx("context-menu__item", item.tone === "danger" && "retro-btn--danger")}
              disabled={item.disabled}
              onClick={() => {
                item.onSelect();
                onClose();
              }}
            >
              <span className="flex w-4 shrink-0 justify-center" aria-hidden="true">
                {Icon ? <Icon size={14} /> : null}
              </span>
              <span>{item.label}</span>
            </button>
          </div>
        );
      })}
    </div>,
    document.body,
  );
}
