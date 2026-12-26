import { describe, expect, it } from "vitest";
import { getAllShortcutItems, shortcutGroups } from "@/os/shortcuts/registry";

describe("Shortcut registry", () => {
  it("gives every shortcut a unique id and content", () => {
    const items = getAllShortcutItems();
    const ids = items.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const item of items) {
      expect(item.description.length).toBeGreaterThan(5);
      expect(item.keys.length).toBeGreaterThan(0);
      for (const combination of item.keys) {
        expect(combination.length).toBeGreaterThan(0);
      }
    }
  });

  it("documents the core operating system shortcuts", () => {
    const items = getAllShortcutItems();
    const byId = new Map(items.map((item) => [item.id, item]));
    expect(byId.get("help")?.keys).toEqual([["F1"]]);
    expect(byId.get("start-menu")?.keys).toEqual([["Ctrl", "Shift", "S"]]);
    expect(byId.get("search")?.keys).toEqual([["Ctrl", "Shift", "F"]]);
    expect(byId.get("next-window")?.keys).toEqual([["F6"]]);
    expect(byId.get("previous-window")?.keys).toEqual([["Shift", "F6"]]);
    expect(byId.get("close-window")?.keys).toEqual([["Ctrl", "Shift", "X"]]);
    expect(byId.get("reset-app")?.keys).toEqual([["Ctrl", "Shift", "Backspace"]]);
    expect(byId.get("window-maximize")?.keys).toEqual([["Enter"]]);
    expect(byId.get("mines-flag")?.keys).toEqual([["F"]]);
    expect(byId.get("paint-undo")?.keys).toEqual([["Ctrl", "Z"]]);
  });

  it("keeps each shortcut in exactly one documented group", () => {
    const grouped = shortcutGroups.flatMap((group) =>
      group.items.map((item) => ({ id: item.id, group: group.title })),
    );
    const items = getAllShortcutItems();
    expect(grouped).toHaveLength(items.length);
    for (const item of items) {
      const match = grouped.find((entry) => entry.id === item.id);
      expect(match?.group).toBe(item.group);
    }
    for (const group of shortcutGroups) {
      expect(group.title.length).toBeGreaterThan(0);
      expect(group.description.length).toBeGreaterThan(0);
    }
  });
});
