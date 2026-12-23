import { beforeEach, describe, expect, it } from "vitest";
import {
  DESKTOP_GRID,
  clampIconPosition,
  desktopIcons,
  getDefaultIconPosition,
} from "@/config/desktop-icons";
import { useDesktopStore } from "@/stores/desktopStore";

const STORAGE_KEY = "mohsen-os:desktop:v1";

describe("desktopStore", () => {
  beforeEach(() => {
    useDesktopStore.setState({
      positions: {},
      labels: {},
      unlockedEggs: [],
      hasHydrated: false,
      refreshNonce: 0,
    });
  });

  it("starts with no overrides or unlocked eggs", () => {
    const state = useDesktopStore.getState();
    expect(state.positions).toEqual({});
    expect(state.labels).toEqual({});
    expect(state.unlockedEggs).toEqual([]);
  });

  it("stores rounded icon positions and clamps them to the viewport", () => {
    const store = useDesktopStore.getState();
    store.setIconPosition("projects", { x: 40.6, y: 30.2 });
    expect(useDesktopStore.getState().positions.projects).toEqual({ x: 41, y: 30 });

    store.setIconPosition("about", { x: -50, y: 5000 }, { width: 1024, height: 768 });
    expect(useDesktopStore.getState().positions.about).toEqual({ x: 2, y: 768 - 86 });

    store.setIconPosition("experience", { x: 5000, y: -20 }, { width: 1024, height: 768 });
    expect(useDesktopStore.getState().positions.experience).toEqual({
      x: 1024 - 90,
      y: 2,
    });
  });

  it("keeps icon positions inside the desktop bounds helper", () => {
    expect(clampIconPosition({ x: 300, y: 200 }, 1024, 768)).toEqual({ x: 300, y: 200 });
    expect(clampIconPosition({ x: 0, y: 0 }, 50, 50)).toEqual({ x: 2, y: 2 });
  });

  it("resets an icon position override", () => {
    const store = useDesktopStore.getState();
    store.setIconPosition("projects", { x: 100, y: 100 });
    store.resetIconPosition("projects");
    expect(useDesktopStore.getState().positions).toEqual({});
  });

  it("arranges visible icons into a safe grid", () => {
    const viewport = { width: 1024, height: 200 };
    const ids = ["my-computer", "projects", "about", "experience", "skills"];
    useDesktopStore.getState().arrangeIcons(viewport, ids);
    const positions = useDesktopStore.getState().positions;
    ids.forEach((id, index) => {
      expect(positions[id]).toEqual(
        clampIconPosition(getDefaultIconPosition(index, viewport.height), viewport.width, viewport.height),
      );
    });
    const xValues = new Set(ids.map((id) => positions[id]?.x));
    expect(xValues.size).toBeGreaterThan(1);
    expect(DESKTOP_GRID.columnGap).toBeGreaterThan(0);
  });

  it("renames only renamable icons with trimmed, bounded labels", () => {
    const store = useDesktopStore.getState();
    store.renameIcon("projects", "  Selected Work  ");
    expect(useDesktopStore.getState().labels.projects).toBe("Selected Work");

    store.renameIcon("projects", "x".repeat(60));
    expect(useDesktopStore.getState().labels.projects).toHaveLength(36);

    store.renameIcon("projects", "   ");
    expect(useDesktopStore.getState().labels.projects).toHaveLength(36);

    const renamable = desktopIcons.find((icon) => !icon.renamable);
    expect(renamable).toBeDefined();
    if (renamable) {
      store.renameIcon(renamable.id, "Hacked");
      expect(useDesktopStore.getState().labels[renamable.id]).toBeUndefined();
    }
    store.renameIcon("does-not-exist", "Nope");
    expect(useDesktopStore.getState().labels["does-not-exist"]).toBeUndefined();
  });

  it("unlocks each egg only once", () => {
    expect(useDesktopStore.getState().unlockEgg("konami")).toBe(true);
    expect(useDesktopStore.getState().unlockEgg("konami")).toBe(false);
    expect(useDesktopStore.getState().unlockedEggs).toEqual(["konami"]);

    expect(useDesktopStore.getState().unlockEgg("terminal-coffee")).toBe(true);
    expect(useDesktopStore.getState().unlockEgg("terminal-coffee")).toBe(false);
    expect(useDesktopStore.getState().unlockEgg("terminal-sudo")).toBe(true);
    expect(useDesktopStore.getState().unlockEgg("clippy-fan")).toBe(true);
    expect(useDesktopStore.getState().unlockedEggs).toHaveLength(4);
  });

  it("refreshes the desktop, clamps positions and increments the nonce", () => {
    useDesktopStore.getState().setIconPosition("projects", { x: 2000, y: 900 });
    useDesktopStore.getState().refreshDesktop();
    expect(useDesktopStore.getState().refreshNonce).toBe(1);
    expect(useDesktopStore.getState().positions.projects).toEqual({ x: 2000, y: 900 });

    useDesktopStore.getState().refreshDesktop({ width: 800, height: 600 });
    expect(useDesktopStore.getState().refreshNonce).toBe(2);
    expect(useDesktopStore.getState().positions.projects).toEqual({
      x: 800 - 90,
      y: 600 - 86,
    });
  });

  it("persists layout overrides and unlocked eggs", () => {
    useDesktopStore.getState().setIconPosition("projects", { x: 20, y: 30 });
    useDesktopStore.getState().unlockEgg("konami");
    const raw = window.localStorage.getItem(STORAGE_KEY);
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw ?? "{}") as {
      state: { positions: Record<string, { x: number; y: number }>; unlockedEggs: string[] };
      version: number;
    };
    expect(parsed.state.positions.projects).toEqual({ x: 20, y: 30 });
    expect(parsed.state.unlockedEggs).toEqual(["konami"]);
    expect(parsed.version).toBe(1);
  });
});
