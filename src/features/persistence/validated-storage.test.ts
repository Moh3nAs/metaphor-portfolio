import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { createValidatedPersistStorage } from "@/features/persistence/validated-storage";

const schema = z.object({
  count: z.number().int().min(0),
  theme: z.enum(["classic", "midnight"]),
});

type State = z.infer<typeof schema>;

function setup() {
  const storage = createValidatedPersistStorage<State>("test:key", schema);
  return { storage };
}

describe("createValidatedPersistStorage", () => {
  it("round-trips valid state", () => {
    const { storage } = setup();
    storage.setItem("test:key", { state: { count: 3, theme: "midnight" }, version: 1 });
    expect(storage.getItem("test:key")).toEqual({
      state: { count: 3, theme: "midnight" },
      version: 1,
    });
  });

  it("returns null when nothing is stored", () => {
    const { storage } = setup();
    expect(storage.getItem("test:key")).toBeNull();
  });

  it("omits version when it was not persisted", () => {
    const { storage } = setup();
    window.localStorage.setItem(
      "test:key",
      JSON.stringify({ state: { count: 0, theme: "classic" } }),
    );
    const result = storage.getItem("test:key");
    expect(result).toEqual({ state: { count: 0, theme: "classic" } });
    expect(result && "version" in result).toBe(false);
  });

  it("discards malformed JSON and removes the key", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { storage } = setup();
    window.localStorage.setItem("test:key", "{not json");
    expect(storage.getItem("test:key")).toBeNull();
    expect(window.localStorage.getItem("test:key")).toBeNull();
    expect(warn).toHaveBeenCalled();
  });

  it("discards payloads with an unexpected envelope", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { storage } = setup();
    window.localStorage.setItem("test:key", JSON.stringify({ nope: true }));
    expect(storage.getItem("test:key")).toBeNull();
    expect(window.localStorage.getItem("test:key")).toBeNull();
    expect(warn).toHaveBeenCalled();
  });

  it("discards schema-invalid or outdated state", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { storage } = setup();
    window.localStorage.setItem(
      "test:key",
      JSON.stringify({ state: { count: -5, theme: "classic" }, version: 1 }),
    );
    expect(storage.getItem("test:key")).toBeNull();
    expect(window.localStorage.getItem("test:key")).toBeNull();
    expect(warn).toHaveBeenCalled();
  });

  it("handles unavailable storage without throwing", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const getItem = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    const removeItem = vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const { storage } = setup();
    expect(storage.getItem("test:key")).toBeNull();
    expect(() => storage.setItem("test:key", { state: { count: 1, theme: "classic" } })).not.toThrow();
    expect(() => storage.removeItem("test:key")).not.toThrow();
    expect(warn).toHaveBeenCalledTimes(3);
    getItem.mockRestore();
    setItem.mockRestore();
    removeItem.mockRestore();
  });

  it("removes entries with removeItem", () => {
    const { storage } = setup();
    storage.setItem("test:key", { state: { count: 1, theme: "classic" } });
    storage.removeItem("test:key");
    expect(storage.getItem("test:key")).toBeNull();
  });
});
