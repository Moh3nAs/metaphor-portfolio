import { beforeEach, describe, expect, it, vi } from "vitest";
import { useClippyStore } from "@/stores/clippyStore";

const STORAGE_KEY = "mohsen-os:clippy:v1";

describe("clippyStore", () => {
  beforeEach(() => {
    useClippyStore.setState({
      enabled: true,
      frequency: "normal",
      recentIds: [],
      lastDismissedAt: null,
      clickCount: 0,
      bubble: null,
    });
  });

  it("shows a message and records it in recency without duplicates", () => {
    const store = useClippyStore.getState();
    store.showMessage({ id: "a", context: "desktop", trigger: "context", text: "First" });
    const bubble = useClippyStore.getState().bubble;
    expect(bubble).toMatchObject({ messageId: "a", text: "First" });
    expect(typeof bubble?.shownAt).toBe("number");
    expect(useClippyStore.getState().recentIds).toEqual(["a"]);

    useClippyStore.getState().showMessage({ id: "b", context: "desktop", trigger: "context", text: "Second" });
    useClippyStore.getState().showMessage({ id: "a", context: "desktop", trigger: "context", text: "First again" });
    expect(useClippyStore.getState().recentIds).toEqual(["b", "a"]);
  });

  it("caps the recent-message memory", () => {
    for (let index = 0; index < 20; index += 1) {
      useClippyStore.getState().recordRecent(`msg-${index}`);
    }
    const recent = useClippyStore.getState().recentIds;
    expect(recent).toHaveLength(12);
    expect(recent[0]).toBe("msg-8");
    expect(recent[recent.length - 1]).toBe("msg-19");
  });

  it("hides and dismisses bubbles, recording the dismissal time", () => {
    const now = vi.spyOn(Date, "now").mockReturnValue(50_000);
    useClippyStore.getState().showMessage({ id: "a", context: "desktop", trigger: "context", text: "Hi" });
    useClippyStore.getState().hideBubble();
    expect(useClippyStore.getState().bubble).toBeNull();
    expect(useClippyStore.getState().lastDismissedAt).toBeNull();

    useClippyStore.getState().showMessage({ id: "a", context: "desktop", trigger: "context", text: "Hi" });
    useClippyStore.getState().dismissBubble();
    expect(useClippyStore.getState().bubble).toBeNull();
    expect(useClippyStore.getState().lastDismissedAt).toBe(50_000);
    now.mockRestore();
  });

  it("turning Clippy off clears the current bubble", () => {
    useClippyStore.getState().showMessage({ id: "a", context: "desktop", trigger: "context", text: "Hi" });
    useClippyStore.getState().setEnabled(false);
    expect(useClippyStore.getState().enabled).toBe(false);
    expect(useClippyStore.getState().bubble).toBeNull();
    useClippyStore.getState().setFrequency("chatty");
    expect(useClippyStore.getState().frequency).toBe("chatty");
  });

  it("counts clicks and resets to defaults", () => {
    expect(useClippyStore.getState().incrementClickCount()).toBe(1);
    expect(useClippyStore.getState().incrementClickCount()).toBe(2);
    useClippyStore.getState().setFrequency("rare");
    useClippyStore.getState().recordRecent("x");
    useClippyStore.getState().showMessage({ id: "a", context: "desktop", trigger: "context", text: "Hi" });
    useClippyStore.getState().resetClippy();
    const state = useClippyStore.getState();
    expect(state.clickCount).toBe(0);
    expect(state.frequency).toBe("normal");
    expect(state.recentIds).toEqual([]);
    expect(state.bubble).toBeNull();
    expect(state.enabled).toBe(true);
  });

  it("persists preferences and memory but not the transient bubble", () => {
    useClippyStore.getState().setFrequency("rare");
    useClippyStore.getState().incrementClickCount();
    useClippyStore.getState().showMessage({ id: "a", context: "desktop", trigger: "context", text: "Hi" });
    const raw = window.localStorage.getItem(STORAGE_KEY);
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw ?? "{}") as {
      state: Record<string, unknown>;
      version: number;
    };
    expect(parsed.state).toMatchObject({
      frequency: "rare",
      clickCount: 1,
      recentIds: ["a"],
      enabled: true,
    });
    expect(parsed.state.bubble).toBeUndefined();
    expect(parsed.version).toBe(1);
  });
});
