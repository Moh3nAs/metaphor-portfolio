"use client";

import {
  ChevronRight,
  FolderOpen,
  Gamepad2,
  HelpCircle,
  Power,
  Search,
  Settings,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { getAppMeta } from "@/os/application-registry/metadata";
import { useDesktopLauncher } from "@/os/desktop/DesktopLauncherContext";
import type { AppId } from "@/types/app";

type SubmenuId = "programs" | "games" | "accessories" | "settings";

interface SubmenuDefinition {
  label: string;
  appIds: AppId[];
}

const SUBMENUS: Record<SubmenuId, SubmenuDefinition> = {
  programs: {
    label: "Programs",
    appIds: ["projects", "experience", "skills", "resume", "about", "contact", "my-computer"],
  },
  games: { label: "Games", appIds: ["minesweeper", "snake"] },
  accessories: { label: "Accessories", appIds: ["notepad", "terminal", "paint"] },
  settings: { label: "Settings", appIds: ["control-panel"] },
};

type MainEntry =
  | { id: SubmenuId; kind: "submenu"; label: string; description: string; icon: LucideIcon }
  | { id: "help" | "search" | "shutdown"; kind: "action"; label: string; description: string; icon: LucideIcon };

const MAIN_ENTRIES: MainEntry[] = [
  { id: "programs", kind: "submenu", label: "Programs", description: "Portfolio applications", icon: FolderOpen },
  { id: "games", kind: "submenu", label: "Games", description: "Minesweeper and Snake", icon: Gamepad2 },
  { id: "accessories", kind: "submenu", label: "Accessories", description: "Notepad, Terminal, Paint", icon: Wrench },
  { id: "settings", kind: "submenu", label: "Settings", description: "Control Panel", icon: Settings },
  { id: "help", kind: "action", label: "Help", description: "Shortcuts and tips (F1)", icon: HelpCircle },
  { id: "search", kind: "action", label: "Search…", description: "Find apps and content", icon: Search },
  { id: "shutdown", kind: "action", label: "Shut Down…", description: "Restart or turn off the OS", icon: Power },
];

export interface StartMenuProps {
  onClose: () => void;
  onOpenSearch: () => void;
  onRequestShutdown: () => void;
}

function listButtons(container: HTMLElement | null): HTMLButtonElement[] {
  if (!container) return [];
  return Array.from(container.querySelectorAll<HTMLButtonElement>("button[role='menuitem']"));
}

function moveFocus(container: HTMLElement | null, direction: "next" | "previous" | "first" | "last"): void {
  const buttons = listButtons(container);
  if (buttons.length === 0) return;
  const currentIndex = buttons.indexOf(document.activeElement as HTMLButtonElement);
  let nextIndex: number;
  if (direction === "first") nextIndex = 0;
  else if (direction === "last") nextIndex = buttons.length - 1;
  else if (direction === "next") nextIndex = (currentIndex + 1 + buttons.length) % buttons.length;
  else nextIndex = (currentIndex - 1 + buttons.length) % buttons.length;
  buttons[nextIndex]?.focus();
}

function focusStartButton(): void {
  document.querySelector<HTMLButtonElement>("[data-start-button]")?.focus();
}

/**
 * Classic Start menu with keyboard-driven submenus. Focus starts on the first
 * item; Arrow keys move, ArrowRight opens a submenu, ArrowLeft returns, Escape
 * closes the menu and restores focus to the Start button.
 */
export function StartMenu({ onClose, onOpenSearch, onRequestShutdown }: StartMenuProps) {
  const launcher = useDesktopLauncher();
  const [openSubmenu, setOpenSubmenu] = useState<SubmenuId | null>(null);
  const [submenuPosition, setSubmenuPosition] = useState<{ top: number; maxHeight: number } | null>(
    null,
  );
  const menuRef = useRef<HTMLDivElement>(null);
  const mainListRef = useRef<HTMLDivElement>(null);
  const submenuListRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const pendingFocusRef = useRef<{ target: "submenu" } | { target: "main"; entryId?: SubmenuId } | null>(
    null,
  );

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    listButtons(mainListRef.current)[0]?.focus();
  }, []);

  // Align the submenu's first row with the hovered/focused parent item (the
  // classic Start menu behaviour), sliding it up only when it would run past
  // the taskbar or the top of the viewport.
  useLayoutEffect(() => {
    if (!openSubmenu) return;
    const menu = menuRef.current;
    const submenu = submenuListRef.current;
    const anchor = mainListRef.current?.querySelector<HTMLButtonElement>(
      `[data-entry-id="${openSubmenu}"]`,
    );
    if (!menu || !submenu || !anchor) return;

    const VIEWPORT_MARGIN = 6;
    const taskbarTop =
      document.querySelector<HTMLElement>(".taskbar")?.getBoundingClientRect().top ??
      window.innerHeight;
    const boundaryTop = VIEWPORT_MARGIN;
    const boundaryBottom = Math.min(window.innerHeight, taskbarTop) - VIEWPORT_MARGIN;
    const availableHeight = Math.max(120, boundaryBottom - boundaryTop);

    const naturalHeight = submenu.scrollHeight;
    const height = Math.min(naturalHeight, availableHeight);
    const menuTop = menu.getBoundingClientRect().top;
    const anchorTop = anchor.getBoundingClientRect().top;

    let top = anchorTop;
    if (top + height > boundaryBottom) top = boundaryBottom - height;
    top = Math.max(boundaryTop, top);

    const nextTop = Math.round(top - menuTop);
    const nextMaxHeight = Math.min(520, Math.floor(availableHeight));
    setSubmenuPosition((current) =>
      current && current.top === nextTop && current.maxHeight === nextMaxHeight
        ? current
        : { top: nextTop, maxHeight: nextMaxHeight },
    );
  }, [openSubmenu]);

  useEffect(() => {
    const pending = pendingFocusRef.current;
    if (!pending) return;
    pendingFocusRef.current = null;
    if (pending.target === "submenu") {
      listButtons(submenuListRef.current)[0]?.focus();
      return;
    }
    const buttons = listButtons(mainListRef.current);
    const match = pending.entryId
      ? buttons.find((button) => button.dataset.entryId === pending.entryId)
      : undefined;
    (match ?? buttons[0])?.focus();
  }, [openSubmenu]);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (menuRef.current?.contains(target)) return;
      if (target.closest("[data-start-button]")) return;
      onCloseRef.current();
    };
    document.addEventListener("pointerdown", handlePointerDown, true);
    return () => document.removeEventListener("pointerdown", handlePointerDown, true);
  }, []);

  const closeAndRestoreFocus = useCallback(() => {
    onClose();
    focusStartButton();
  }, [onClose]);

  const launchApp = useCallback(
    (appId: AppId) => {
      const meta = getAppMeta(appId);
      launcher.openApp(appId, meta.defaultRoute);
      onClose();
    },
    [launcher, onClose],
  );

  const activateAction = useCallback(
    (entryId: "help" | "search" | "shutdown") => {
      if (entryId === "help") {
        launcher.openApp("help", "/help");
        onClose();
      } else if (entryId === "search") {
        onClose();
        onOpenSearch();
      } else {
        onClose();
        onRequestShutdown();
      }
    },
    [launcher, onClose, onOpenSearch, onRequestShutdown],
  );

  const openSubmenuWithFocus = useCallback(
    (id: SubmenuId) => {
      if (openSubmenu === id) {
        listButtons(submenuListRef.current)[0]?.focus();
        return;
      }
      pendingFocusRef.current = { target: "submenu" };
      setOpenSubmenu(id);
    },
    [openSubmenu],
  );

  const handleMainKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, entry: MainEntry) => {
      switch (event.key) {
        case "ArrowDown":
          event.preventDefault();
          moveFocus(mainListRef.current, "next");
          break;
        case "ArrowUp":
          event.preventDefault();
          moveFocus(mainListRef.current, "previous");
          break;
        case "Home":
          event.preventDefault();
          moveFocus(mainListRef.current, "first");
          break;
        case "End":
          event.preventDefault();
          moveFocus(mainListRef.current, "last");
          break;
        case "Tab":
          event.preventDefault();
          moveFocus(mainListRef.current, event.shiftKey ? "previous" : "next");
          break;
        case "ArrowRight":
          if (entry.kind === "submenu") {
            event.preventDefault();
            openSubmenuWithFocus(entry.id);
          }
          break;
        case "Escape":
          event.preventDefault();
          event.stopPropagation();
          closeAndRestoreFocus();
          break;
        case "Enter":
        case " ":
          if (entry.kind === "submenu") {
            event.preventDefault();
            openSubmenuWithFocus(entry.id);
          }
          break;
        default:
          break;
      }
    },
    [closeAndRestoreFocus, openSubmenuWithFocus],
  );

  const handleSubmenuKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      switch (event.key) {
        case "ArrowDown":
          event.preventDefault();
          moveFocus(submenuListRef.current, "next");
          break;
        case "ArrowUp":
          event.preventDefault();
          moveFocus(submenuListRef.current, "previous");
          break;
        case "Home":
          event.preventDefault();
          moveFocus(submenuListRef.current, "first");
          break;
        case "End":
          event.preventDefault();
          moveFocus(submenuListRef.current, "last");
          break;
        case "Tab":
          event.preventDefault();
          moveFocus(submenuListRef.current, event.shiftKey ? "previous" : "next");
          break;
        case "ArrowLeft": {
          event.preventDefault();
          pendingFocusRef.current = { target: "main", entryId: openSubmenu ?? undefined };
          setOpenSubmenu(null);
          break;
        }
        case "Backspace":
          event.preventDefault();
          pendingFocusRef.current = { target: "main", entryId: openSubmenu ?? undefined };
          setOpenSubmenu(null);
          break;
        case "Escape":
          event.preventDefault();
          event.stopPropagation();
          closeAndRestoreFocus();
          break;
        default:
          break;
      }
    },
    [closeAndRestoreFocus, openSubmenu],
  );

  const submenuApps = useMemo(() => {
    if (!openSubmenu) return [];
    return SUBMENUS[openSubmenu].appIds.map((appId) => getAppMeta(appId));
  }, [openSubmenu]);

  return (
    <div
      ref={menuRef}
      id="start-menu"
      className="start-menu"
      role="menu"
      aria-label="Start menu"
    >
      <div className="start-menu__brand" aria-hidden="true">
        <span>
          Mohsen <strong>OS 98</strong>
        </span>
      </div>
      <div ref={mainListRef} className="start-menu__items">
        {MAIN_ENTRIES.map((entry) => {
          const Icon = entry.icon;
          const isSubmenu = entry.kind === "submenu";
          const isOpen = isSubmenu && openSubmenu === entry.id;
          return (
            <div key={entry.id}>
              {entry.id === "shutdown" ? <div role="separator" className="start-menu__separator" /> : null}
              <button
                type="button"
                role="menuitem"
                className="start-menu__item"
                data-entry-id={entry.id}
                data-open={isOpen}
                aria-haspopup={isSubmenu ? "menu" : undefined}
                aria-expanded={isSubmenu ? isOpen : undefined}
                onClick={() => {
                  if (entry.kind === "submenu") openSubmenuWithFocus(entry.id);
                  else activateAction(entry.id);
                }}
                onPointerEnter={() => {
                  setOpenSubmenu(entry.kind === "submenu" ? entry.id : null);
                }}
                onKeyDown={(event) => handleMainKeyDown(event, entry)}
              >
                <Icon size={22} aria-hidden="true" className="shrink-0" />
                <span className="start-menu__item-text">
                  <span className="start-menu__item-title">{entry.label}</span>
                  <span className="start-menu__item-description">{entry.description}</span>
                </span>
                {isSubmenu ? <ChevronRight size={15} aria-hidden="true" className="start-menu__chevron" /> : null}
              </button>
            </div>
          );
        })}
      </div>

      {openSubmenu ? (
        <div
          key={openSubmenu}
          ref={submenuListRef}
          role="menu"
          aria-label={SUBMENUS[openSubmenu].label}
          className="start-menu__submenu"
          style={submenuPosition ?? undefined}
          onKeyDown={handleSubmenuKeyDown}
        >
          {submenuApps.map((meta) => (
            <button
              key={meta.id}
              type="button"
              role="menuitem"
              className="start-menu__item"
              onClick={() => launchApp(meta.id)}
            >
              <PixelIcon name={meta.icon} size={26} />
              <span className="start-menu__item-text">
                <span className="start-menu__item-title">{meta.name}</span>
                <span className="start-menu__item-description">{meta.description}</span>
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
