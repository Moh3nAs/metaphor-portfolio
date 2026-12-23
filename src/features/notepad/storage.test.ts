import { describe, expect, it, vi } from "vitest";
import {
  NOTEPAD_MAX_LENGTH,
  NOTEPAD_STORAGE_KEY,
  clearNotepad,
  countNotepadWords,
  loadNotepad,
  saveNotepad,
} from "@/features/notepad/storage";

describe("Notepad storage", () => {
  it("returns an empty document when nothing is saved", () => {
    expect(loadNotepad()).toEqual({ text: "", updatedAt: null });
  });

  it("saves and reloads a note with its timestamp", () => {
    const result = saveNotepad("Interview notes\nCheck accessibility", 123456);
    expect(result).toEqual({ ok: true, updatedAt: 123456 });
    expect(loadNotepad()).toEqual({
      text: "Interview notes\nCheck accessibility",
      updatedAt: 123456,
    });
  });

  it("rejects notes longer than the maximum length", () => {
    const result = saveNotepad("a".repeat(NOTEPAD_MAX_LENGTH + 1));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("too long");
    expect(loadNotepad().text).toBe("");
  });

  it("reports storage failures instead of pretending to save", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    const result = saveNotepad("hello");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("could not be saved");
    expect(error).toHaveBeenCalled();
    setItem.mockRestore();
  });

  it("discards malformed saved JSON", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    window.localStorage.setItem(NOTEPAD_STORAGE_KEY, "{broken");
    expect(loadNotepad()).toEqual({ text: "", updatedAt: null });
    expect(window.localStorage.getItem(NOTEPAD_STORAGE_KEY)).toBeNull();
    expect(warn).toHaveBeenCalled();
  });

  it("discards saved notes that fail validation", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    window.localStorage.setItem(
      NOTEPAD_STORAGE_KEY,
      JSON.stringify({ text: 42, updatedAt: -1 }),
    );
    expect(loadNotepad()).toEqual({ text: "", updatedAt: null });
    expect(window.localStorage.getItem(NOTEPAD_STORAGE_KEY)).toBeNull();
    expect(warn).toHaveBeenCalled();
  });

  it("clears the saved note and reports storage errors", () => {
    saveNotepad("temporary");
    expect(clearNotepad()).toMatchObject({ ok: true });
    expect(loadNotepad()).toEqual({ text: "", updatedAt: null });

    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const result = clearNotepad();
    expect(result.ok).toBe(false);
    expect(error).toHaveBeenCalled();
  });

  it("counts words ignoring surrounding whitespace", () => {
    expect(countNotepadWords("")).toBe(0);
    expect(countNotepadWords("   \n\t ")).toBe(0);
    expect(countNotepadWords("  one  ")).toBe(1);
    expect(countNotepadWords("one two\nthree\tfour")).toBe(4);
  });
});
