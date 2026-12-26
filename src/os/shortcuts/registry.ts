export interface ShortcutItem {
  id: string;
  /** Key combinations rendered as individual key caps. */
  keys: string[][];
  description: string;
}

export interface ShortcutGroup {
  title: string;
  description: string;
  items: ShortcutItem[];
}

/**
 * Single source of truth for every keyboard shortcut in the OS. The global
 * listener in `useGlobalShortcuts` implements the "Operating system" group;
 * application groups are implemented locally by the app that owns them. The
 * Help app renders this registry, so documentation cannot drift from code.
 */
export const shortcutGroups: ShortcutGroup[] = [
  {
    title: "Operating system",
    description: "Global shortcuts handled by one central listener. They are ignored while typing in a text field (except F1).",
    items: [
      { id: "help", keys: [["F1"]], description: "Open the Help window." },
      { id: "start-menu", keys: [["Ctrl", "Shift", "S"]], description: "Open or close the Start menu. (Windows reserves Ctrl+Esc for the system Start menu, so the browser never receives it.)" },
      { id: "search", keys: [["Ctrl", "Shift", "F"]], description: "Search applications and portfolio content." },
      { id: "next-window", keys: [["F6"]], description: "Switch to the next open window. (Windows reserves Alt+Tab and Alt+F4.)" },
      { id: "previous-window", keys: [["Shift", "F6"]], description: "Switch to the previous open window." },
      { id: "close-window", keys: [["Ctrl", "Shift", "X"]], description: "Close the active window." },
      { id: "reset-app", keys: [["Ctrl", "Shift", "Backspace"]], description: "Reset the active application (where the app supports reset)." },
      { id: "open-notepad", keys: [["Ctrl", "Alt", "N"]], description: "Open Notepad." },
      { id: "open-terminal", keys: [["Ctrl", "Alt", "T"]], description: "Open Terminal." },
      { id: "open-paint", keys: [["Ctrl", "Alt", "P"]], description: "Open Paint." },
      { id: "open-control-panel", keys: [["Ctrl", "Alt", "C"]], description: "Open Control Panel." },
    ],
  },
  {
    title: "Windows",
    description: "Every window can be driven with the keyboard.",
    items: [
      { id: "window-move", keys: [["←", "→", "↑", "↓"]], description: "With the title bar focused, move the window in 16px steps." },
      { id: "window-resize", keys: [["Shift", "←", "↑", "↓", "→"]], description: "With the title bar focused, resize the window in 16px steps." },
      { id: "window-maximize", keys: [["Enter"]], description: "With the title bar focused, maximize or restore the window." },
      { id: "window-controls", keys: [["Tab"]], description: "Reach Minimize, Maximize and Close from the title bar, then press Enter." },
    ],
  },
  {
    title: "Desktop, Start menu and search",
    description: "Icon and menu navigation uses standard desktop conventions.",
    items: [
      { id: "icon-open", keys: [["Enter"]], description: "On a focused desktop icon: open the application. On touch screens, a single tap opens it." },
      { id: "icon-rename", keys: [["F2"]], description: "On a focused renamable icon: rename it (Enter saves, Escape cancels)." },
      { id: "icon-menu", keys: [["Shift", "F10"], ["Context Menu"]], description: "Open the focused icon's context menu." },
      { id: "icon-move-focus", keys: [["←", "→", "↑", "↓"]], description: "Move focus between desktop icons." },
      { id: "icon-move-grid", keys: [["Ctrl", "←"], ["Ctrl", "→"], ["Ctrl", "↑"], ["Ctrl", "↓"]], description: "On a focused desktop icon: move it one grid cell to an empty spot. Occupied cells are rejected." },
      { id: "start-menu-keys", keys: [["↑", "↓"], ["→"], ["←"], ["Esc"]], description: "Move through Start menu items, open a submenu, return or close the menu." },
      { id: "dialog-keys", keys: [["Tab"], ["Esc"]], description: "Cycle focus inside dialogs; Escape closes dismissible dialogs." },
      { id: "context-menu-keys", keys: [["↑", "↓"], ["Esc"]], description: "Move through context menu items; Escape closes the menu and restores focus." },
    ],
  },
  {
    title: "Terminal",
    description: "A safe, simulated command line. Commands never execute real programs.",
    items: [
      { id: "terminal-history", keys: [["↑"], ["↓"]], description: "Browse previously entered commands." },
      { id: "terminal-run", keys: [["Enter"]], description: "Run the typed command. Type help for the command list." },
    ],
  },
  {
    title: "Notepad",
    description: "Notes are saved locally in your browser.",
    items: [
      { id: "notepad-save", keys: [["Ctrl", "S"]], description: "Save the note (asks for a name the first time) and place it on the desktop." },
      { id: "notepad-tab", keys: [["Tab"]], description: "Insert indentation in the note." },
    ],
  },
  {
    title: "Paint",
    description: "The canvas also works with a keyboard pixel cursor.",
    items: [
      { id: "paint-undo", keys: [["Ctrl", "Z"]], description: "Undo the last change." },
      { id: "paint-redo", keys: [["Ctrl", "Y"]], description: "Redo the last undone change." },
      { id: "paint-cursor", keys: [["←", "→", "↑", "↓"]], description: "With the canvas focused, move the pixel cursor." },
      { id: "paint-paint", keys: [["Space"], ["Enter"]], description: "With the canvas focused, apply the current tool at the pixel cursor." },
      { id: "paint-export", keys: [["Ctrl", "S"]], description: "Export the canvas as a PNG file." },
    ],
  },
  {
    title: "Minesweeper",
    description: "Board cells are a keyboard-navigable grid.",
    items: [
      { id: "mines-move", keys: [["←", "→", "↑", "↓"]], description: "Move between cells." },
      { id: "mines-reveal", keys: [["Enter"], ["Space"]], description: "Reveal the focused cell (or chord on a satisfied number)." },
      { id: "mines-flag", keys: [["F"]], description: "Plant or remove a flag on the focused cell." },
    ],
  },
  {
    title: "Snake",
    description: "Steer with the keyboard, swipe on touch screens, or use the on-screen pad.",
    items: [
      { id: "snake-steer", keys: [["←", "→", "↑", "↓"], ["W", "A", "S", "D"]], description: "Steer the snake." },
      { id: "snake-pause", keys: [["Space"]], description: "Pause or resume." },
      { id: "snake-start", keys: [["Enter"]], description: "Start a new game." },
    ],
  },
];

export function getAllShortcutItems(): Array<ShortcutItem & { group: string }> {
  return shortcutGroups.flatMap((group) => group.items.map((item) => ({ ...item, group: group.title })));
}
