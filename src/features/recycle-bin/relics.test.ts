import { describe, expect, it, vi } from "vitest";
import {
  RECYCLE_BIN_STORAGE_KEY,
  getDefaultBinState,
  loadBinState,
  normalizeBinState,
  relics,
  saveBinState,
} from "@/features/recycle-bin/relics";

describe("Recycle Bin relics", () => {
  it("starts with every relic in the bin and an empty shelf", () => {
    const state = getDefaultBinState();
    expect(state.inBin).toEqual(relics.map((relic) => relic.id));
    expect(state.restored).toEqual([]);
    expect(new Set(state.inBin).size).toBe(relics.length);
    for (const relic of relics) {
      expect(relic.name.length).toBeGreaterThan(0);
      expect(relic.lesson.length).toBeGreaterThan(0);
    }
  });

  it("normalises duplicates, unknown ids and overlapping lists", () => {
    const [first, second] = relics;
    if (!first || !second) throw new Error("Expected relics");
    const normalized = normalizeBinState({
      inBin: [first.id, first.id, "ghost", second.id],
      restored: [second.id, "ghost", second.id],
    });
    expect(normalized).toEqual({
      inBin: [first.id],
      restored: [second.id],
    });
  });

  it("saves and reloads bin state", () => {
    const first = relics[0];
    if (!first) throw new Error("Expected a relic");
    const state = { inBin: [first.id], restored: relics.slice(1).map((relic) => relic.id) };
    expect(saveBinState(state)).toBe(true);
    expect(loadBinState()).toEqual(state);
  });

  it("normalises state while saving", () => {
    const first = relics[0];
    if (!first) throw new Error("Expected a relic");
    saveBinState({ inBin: [first.id, first.id], restored: [first.id] });
    const loaded = loadBinState();
    expect(loaded.inBin).toEqual([]);
    expect(loaded.restored).toEqual([first.id]);
  });

  it("falls back to defaults for missing, malformed or invalid data", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    expect(loadBinState()).toEqual(getDefaultBinState());

    window.localStorage.setItem(RECYCLE_BIN_STORAGE_KEY, "{bad");
    expect(loadBinState()).toEqual(getDefaultBinState());
    expect(window.localStorage.getItem(RECYCLE_BIN_STORAGE_KEY)).toBeNull();

    window.localStorage.setItem(RECYCLE_BIN_STORAGE_KEY, JSON.stringify({ inBin: "nope" }));
    expect(loadBinState()).toEqual(getDefaultBinState());
    expect(window.localStorage.getItem(RECYCLE_BIN_STORAGE_KEY)).toBeNull();
    expect(warn).toHaveBeenCalled();
  });

  it("reports when saving fails", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    expect(saveBinState(getDefaultBinState())).toBe(false);
    expect(warn).toHaveBeenCalled();
  });
});
