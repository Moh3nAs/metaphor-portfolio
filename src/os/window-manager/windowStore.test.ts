import { beforeEach, describe, expect, it } from "vitest";
import {
  clampBoundsToViewport,
  computeInitialBounds,
  currentPathOf,
  getWindowCurrentPath,
  INITIAL_VIEWPORT,
  selectActiveRoute,
  selectActiveWindow,
  useWindowStore,
} from "@/os/window-manager/windowStore";
import { useSettingsStore } from "@/stores/settingsStore";
import type { AppId } from "@/types/app";
import type { WindowInstance } from "@/os/window-manager/windowStore";

const store = () => useWindowStore.getState();

function getWindow(id: AppId): WindowInstance {
  const win = store().windows[id];
  if (!win) throw new Error(`Expected window "${id}" to be open.`);
  return win;
}

beforeEach(() => {
  store().resetWindows();
  store().setViewport(INITIAL_VIEWPORT.width, INITIAL_VIEWPORT.height);
  useWindowStore.setState({ announcement: null, announcementSequence: 0 });
  useSettingsStore.setState({ maxWindows: 8 });
});

describe("clampBoundsToViewport", () => {
  it("keeps windows inside the viewport and within size limits", () => {
    const bounds = clampBoundsToViewport(
      { x: -2000, y: -50, width: 2000, height: 10 },
      { width: 400, height: 300 },
      { width: 1200, height: 800 },
      { width: 1280, height: 720 },
    );
    // 120 px of the 1200 px wide window must remain on screen: -1080 is the leftmost x.
    expect(bounds).toEqual({ x: -1080, y: 0, width: 1200, height: 300 });
  });

  it("shrinks oversized minimum sizes to fit a small viewport", () => {
    const bounds = clampBoundsToViewport(
      { x: 500, y: 500, width: 500, height: 500 },
      { width: 400, height: 320 },
      { width: 600, height: 500 },
      { width: 360, height: 300 },
    );
    expect(bounds.width).toBeLessThanOrEqual(360);
    expect(bounds.height).toBeLessThanOrEqual(300);
    expect(bounds.x + bounds.width).toBeGreaterThanOrEqual(120);
    expect(bounds.y).toBeLessThanOrEqual(300 - 44);
  });

  it("leaves at least a draggable title bar strip on screen when placed far right", () => {
    const bounds = clampBoundsToViewport(
      { x: 5000, y: 5000, width: 600, height: 400 },
      { width: 300, height: 240 },
      { width: 900, height: 700 },
      { width: 1280, height: 720 },
    );
    expect(bounds.x).toBe(1280 - 120);
    expect(bounds.y).toBe(720 - 44);
  });
});

describe("computeInitialBounds", () => {
  it("produces bounds that respect app min/max sizes and the viewport", () => {
    const bounds = computeInitialBounds("minesweeper", { width: 1024, height: 700 }, 0);
    expect(bounds.width).toBeGreaterThanOrEqual(360);
    expect(bounds.height).toBeGreaterThanOrEqual(440);
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.y).toBeGreaterThanOrEqual(0);
  });
});

describe("opening and closing windows", () => {
  it("opens a singleton app once and re-focuses the existing instance", () => {
    const first = store().openWindow("about");
    const second = store().openWindow("about", { path: "/about" });
    expect(first).toMatchObject({ ok: true, created: true, id: "about" });
    expect(second).toMatchObject({ ok: true, created: false, id: "about" });
    expect(Object.keys(store().windows)).toHaveLength(1);
    expect(store().activeId).toBe("about");
    expect(store().stack).toEqual(["about"]);
  });

  it("gives each window a stable unique id and stacks new windows on top", () => {
    store().openWindow("about");
    store().openWindow("projects");
    store().openWindow("skills");
    expect(store().stack).toEqual(["about", "projects", "skills"]);
    expect(store().activeId).toBe("skills");

    store().focusWindow("about");
    expect(store().stack).toEqual(["projects", "skills", "about"]);
    expect(store().activeId).toBe("about");
  });

  it("focuses the topmost visible remaining window when the active window closes", () => {
    store().openWindow("about");
    store().openWindow("projects");
    store().openWindow("skills");
    store().minimizeWindow("skills");
    store().focusWindow("projects");

    const next = store().closeWindow("projects");
    expect(next).toBe("about");
    expect(store().activeId).toBe("about");

    // Closing a background window does not steal focus.
    store().openWindow("contact");
    expect(store().closeWindow("about")).toBe("contact");
    expect(store().activeId).toBe("contact");
  });

  it("returns null as active window when the last window closes", () => {
    store().openWindow("about");
    expect(store().closeWindow("about")).toBeNull();
    expect(store().windows).toEqual({});
    expect(store().stack).toEqual([]);
  });

  it("enforces the configured maximum window count with an explicit limit result", () => {
    useSettingsStore.setState({ maxWindows: 3 });
    expect(store().openWindow("about").ok).toBe(true);
    expect(store().openWindow("projects").ok).toBe(true);
    expect(store().openWindow("skills").ok).toBe(true);

    const blocked = store().openWindow("contact");
    expect(blocked).toEqual({ ok: false, reason: "limit", limit: 3 });
    expect(Object.keys(store().windows)).toHaveLength(3);
    // Re-focusing an already-open app is still allowed at the limit.
    expect(store().openWindow("about")).toMatchObject({ ok: true, created: false });
  });

  it("always opens the requested path for a brand new window", () => {
    const result = store().openWindow("projects", { path: "/projects/industrial-construction-platform" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.id).toBe("projects");
    expect(currentPathOf(getWindow("projects"))).toBe(
      "/projects/industrial-construction-platform",
    );
    expect(selectActiveRoute(store())).toBe("/projects/industrial-construction-platform");
  });

  it("falls back to the default route when a new window is given a foreign path", () => {
    const result = store().openWindow("about", { path: "/projects" });
    expect(result.ok).toBe(true);
    expect(result.ok && result.id).toBe("about");
    expect(currentPathOf(getWindow("about"))).toBe("/about");
  });
});

describe("minimize, restore and maximize", () => {
  it("minimizes the active window and activates the next visible one", () => {
    store().openWindow("about");
    store().openWindow("projects");
    store().minimizeWindow("projects");
    expect(store().windows.projects?.minimized).toBe(true);
    expect(store().activeId).toBe("about");

    // Minimizing the last visible window leaves no active window.
    store().minimizeWindow("about");
    expect(store().activeId).toBeNull();
  });

  it("restores a minimized window to the top and focuses it", () => {
    store().openWindow("about");
    store().openWindow("projects");
    store().minimizeWindow("projects");
    store().restoreWindow("projects");
    expect(store().windows.projects?.minimized).toBe(false);
    expect(store().activeId).toBe("projects");
    expect(store().stack[store().stack.length - 1]).toBe("projects");
  });

  it("maximizes to the viewport and restores the previous bounds", () => {
    store().openWindow("about");
    const before = getWindow("about").bounds;
    store().toggleMaximize("about");
    expect(store().windows.about?.maximized).toBe(true);
    expect(store().windows.about?.bounds).toEqual({
      x: 0,
      y: 0,
      width: INITIAL_VIEWPORT.width,
      height: INITIAL_VIEWPORT.height,
    });
    expect(store().windows.about?.restoreBounds).toEqual(before);

    store().toggleMaximize("about");
    expect(store().windows.about?.maximized).toBe(false);
    expect(store().windows.about?.bounds).toEqual(before);
    expect(store().windows.about?.restoreBounds).toBeNull();
  });

  it("prevents moving a maximized window until it is restored", () => {
    store().openWindow("about");
    store().toggleMaximize("about");
    store().setBounds("about", { x: 10, y: 10, width: 500, height: 400 });
    expect(store().windows.about?.bounds).toEqual({
      x: 0,
      y: 0,
      width: INITIAL_VIEWPORT.width,
      height: INITIAL_VIEWPORT.height,
    });
  });

  it("clamps bounds updates and viewport resizes so windows stay reachable", () => {
    store().openWindow("about");
    store().setBounds("about", { x: 99999, y: 99999, width: 100, height: 100 });
    const clamped = getWindow("about").bounds;
    expect(clamped.width).toBeGreaterThanOrEqual(360);
    expect(clamped.height).toBeGreaterThanOrEqual(300);
    expect(clamped.x).toBeLessThanOrEqual(INITIAL_VIEWPORT.width - 120);
    expect(clamped.y).toBeLessThanOrEqual(INITIAL_VIEWPORT.height - 44);

    store().setViewport(800, 600);
    const resized = getWindow("about").bounds;
    expect(resized.x).toBeGreaterThanOrEqual(800 - 120 - resized.width);
    expect(resized.x).toBeLessThanOrEqual(800 - 120);
    expect(resized.y).toBeLessThanOrEqual(600 - 44);
  });

  it("keeps a maximized window fitted to the new viewport on resize", () => {
    store().openWindow("about");
    store().toggleMaximize("about");
    store().setViewport(1000, 640);
    expect(store().windows.about?.bounds).toEqual({ x: 0, y: 0, width: 1000, height: 640 });
  });
});

describe("per-window navigation history", () => {
  beforeEach(() => {
    store().openWindow("projects", { path: "/projects" });
  });

  it("pushes entries, moves back and forward, and truncates forward history on a new push", () => {
    store().pushHistory("projects", "/projects/organizational-automation-platform");
    store().pushHistory("projects", "/projects/industrial-construction-platform");
    let current = getWindow("projects");
    expect(current.history).toEqual([
      "/projects",
      "/projects/organizational-automation-platform",
      "/projects/industrial-construction-platform",
    ]);
    expect(current.historyIndex).toBe(2);

    store().goToHistoryIndex("projects", 1);
    expect(currentPathOf(getWindow("projects"))).toBe(
      "/projects/organizational-automation-platform",
    );

    store().pushHistory("projects", "/projects/new-case-study");
    current = getWindow("projects");
    expect(current.history).toEqual([
      "/projects",
      "/projects/organizational-automation-platform",
      "/projects/new-case-study",
    ]);
    expect(current.historyIndex).toBe(2);
    store().goToHistoryIndex("projects", 3);
    expect(getWindow("projects").historyIndex).toBe(2);
  });

  it("replaces the current entry without adding history", () => {
    store().replaceHistory("projects", "/projects/replaced");
    expect(store().windows.projects?.history).toEqual(["/projects/replaced"]);
    expect(store().windows.projects?.historyIndex).toBe(0);
  });

  it("ignores pushes for unknown windows and duplicate paths", () => {
    store().pushHistory("missing", "/projects/foo");
    store().pushHistory("projects", "/projects");
    expect(store().windows.projects?.history).toEqual(["/projects"]);
  });

  it("mutates history only for the targeted window", () => {
    store().openWindow("about");
    store().pushHistory("about", "/about/ignored?x=1");
    store().replaceHistory("about", "/about");
    expect(store().windows.projects?.history).toEqual(["/projects"]);
  });

  it("re-opening an existing app with a new valid path pushes or replaces per historyMode", () => {
    store().openWindow("projects", {
      path: "/projects/industrial-construction-platform",
      historyMode: "push",
    });
    expect(store().windows.projects?.history).toEqual([
      "/projects",
      "/projects/industrial-construction-platform",
    ]);
    store().openWindow("projects", {
      path: "/projects/organizational-automation-platform",
      historyMode: "replace",
    });
    expect(store().windows.projects?.history).toEqual([
      "/projects",
      "/projects/organizational-automation-platform",
    ]);
  });
});

describe("syncToPath (browser URL → windows)", () => {
  it("opens the owning app when it is not open yet", () => {
    expect(store().syncToPath("/skills")).toEqual({ ok: true });
    expect(store().windows.skills).toBeDefined();
    expect(store().activeId).toBe("skills");
    expect(selectActiveRoute(store())).toBe("/skills");
  });

  it("navigates an existing app to the synced project detail and back via history", () => {
    store().openWindow("projects");
    store().syncToPath("/projects/industrial-construction-platform");
    expect(currentPathOf(getWindow("projects"))).toBe(
      "/projects/industrial-construction-platform",
    );

    store().syncToPath("/projects");
    const projects = getWindow("projects");
    expect(currentPathOf(projects)).toBe("/projects");
    expect(projects.history).toEqual([
      "/projects",
      "/projects/industrial-construction-platform",
    ]);
    expect(projects.historyIndex).toBe(0);
  });

  it("focuses the owning app when its path is requested again", () => {
    store().openWindow("about");
    store().openWindow("projects");
    store().syncToPath("/about");
    expect(store().activeId).toBe("about");
    expect(store().windows.projects?.history).toEqual(["/projects"]);
  });

  it("clears the active window on the desktop root route", () => {
    store().openWindow("about");
    store().syncToPath("/");
    expect(store().activeId).toBeNull();
    expect(store().windows.about).toBeDefined();
  });

  it("does nothing for unknown paths and reports limits when opening is blocked", () => {
    expect(store().syncToPath("/nowhere")).toEqual({ ok: true });
    expect(Object.keys(store().windows)).toHaveLength(0);

    useSettingsStore.setState({ maxWindows: 3 });
    store().openWindow("about");
    store().openWindow("skills");
    store().openWindow("contact");
    expect(store().syncToPath("/projects")).toEqual({ ok: false, reason: "limit", limit: 3 });
    expect(store().windows.projects).toBeUndefined();
  });
});

describe("focus cycling and announcements", () => {
  it("cycles forward through visible windows and backwards with reverse", () => {
    store().openWindow("about");
    store().openWindow("projects");
    store().openWindow("skills");
    store().minimizeWindow("projects");

    expect(store().activeId).toBe("skills");
    store().cycleFocus(false);
    expect(store().activeId).toBe("about");
    store().cycleFocus(false);
    expect(store().activeId).toBe("skills");
    store().cycleFocus(true);
    expect(store().activeId).toBe("about");
  });

  it("does nothing when cycling with no visible windows", () => {
    expect(() => store().cycleFocus()).not.toThrow();
    expect(store().activeId).toBeNull();
  });

  it("maintains a monotonically increasing announcement sequence", () => {
    store().openWindow("about");
    const first = store().announcement;
    store().openWindow("projects");
    const second = store().announcement;
    expect(first?.text).toBe("About Me opened.");
    expect(second?.text).toBe("Projects opened.");
    expect((second?.sequence ?? 0) > (first?.sequence ?? 0)).toBe(true);
  });

  it("refreshes and resets a window through tokens without touching window identity", () => {
    store().openWindow("notepad");
    store().refreshWindow("notepad");
    store().resetWindow("notepad");
    const window = store().windows.notepad;
    expect(window?.refreshToken).toBe(1);
    expect(window?.resetToken).toBe(1);
    expect(window?.id).toBe("notepad");
  });

  it("shows friendly names in announcements", () => {
    store().openWindow("about");
    expect(store().announcement?.text).toBe("About Me opened.");
    store().minimizeWindow("about");
    expect(store().announcement?.text).toBe("About Me minimized.");
    store().restoreWindow("about");
    expect(store().announcement?.text).toBe("About Me restored.");
    store().toggleMaximize("about");
    expect(store().announcement?.text).toBe("About Me maximized.");
    store().closeWindow("about");
    expect(store().announcement?.text).toBe("About Me closed.");
  });

  it("exposes selectors for the active window and route", () => {
    expect(selectActiveWindow(store())).toBeNull();
    store().openWindow("about");
    expect(selectActiveWindow(store())?.appId).toBe("about");
    expect(getWindowCurrentPath(getWindow("about"))).toBe("/about");
  });
});
