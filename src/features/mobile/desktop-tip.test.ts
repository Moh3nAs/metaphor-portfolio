import { describe, expect, it, vi } from "vitest";
import {
  DESKTOP_TIP_STORAGE_KEY,
  dismissDesktopTip,
} from "@/features/mobile/desktop-tip";

describe("mobile desktop tip", () => {
  it("stores a dismissal that survives a fresh read", () => {
    expect(window.localStorage.getItem(DESKTOP_TIP_STORAGE_KEY)).toBeNull();
    expect(dismissDesktopTip()).toBe(true);
    expect(window.localStorage.getItem(DESKTOP_TIP_STORAGE_KEY)).toBe("dismissed");
  });

  it("reports failure without throwing when storage is blocked", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    try {
      expect(dismissDesktopTip()).toBe(false);
      expect(warn).toHaveBeenCalled();
    } finally {
      setItem.mockRestore();
      warn.mockRestore();
    }
  });
});
