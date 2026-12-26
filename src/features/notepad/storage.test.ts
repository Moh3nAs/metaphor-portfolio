import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  countNotepadWords,
  createNoteId,
  deleteNotepadNote,
  loadNotepadNotes,
  NOTEPAD_LEGACY_STORAGE_KEY,
  NOTEPAD_MAX_LENGTH,
  NOTEPAD_MAX_NAME_LENGTH,
  NOTEPAD_MAX_NOTES,
  NOTEPAD_STORAGE_FULL_ERROR,
  NOTEPAD_STORAGE_KEY,
  saveNotepadNote,
} from "@/features/notepad/storage";

const idFactory = () => {
  let next = 0;
  return () => {
    next += 1;
    return `note-${next}`;
  };
};

describe("Notepad storage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("returns an empty list when nothing is saved", () => {
    expect(loadNotepadNotes()).toEqual([]);
  });

  it("saves and reloads named notes with timestamps", () => {
    const result = saveNotepadNote(
      { name: "Interview notes", text: "Follow up\nCheck accessibility" },
      { now: 123456, createId: idFactory() },
    );
    expect(result).toEqual({
      ok: true,
      note: {
        id: "note-1",
        name: "Interview notes",
        text: "Follow up\nCheck accessibility",
        updatedAt: 123456,
      },
    });
    expect(loadNotepadNotes()).toEqual([
      {
        id: "note-1",
        name: "Interview notes",
        text: "Follow up\nCheck accessibility",
        updatedAt: 123456,
      },
    ]);
  });

  it("updates an existing note without asking for another slot", () => {
    const createId = idFactory();
    const first = saveNotepadNote({ name: "One", text: "first" }, { now: 10, createId });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    for (const name of ["Two", "Three"]) {
      expect(saveNotepadNote({ name, text: name }, { createId }).ok).toBe(true);
    }
    const updated = saveNotepadNote(
      { id: first.note.id, name: "One", text: "updated" },
      { now: 20, createId },
    );
    expect(updated).toEqual({
      ok: true,
      note: { id: "note-1", name: "One", text: "updated", updatedAt: 20 },
    });
    expect(loadNotepadNotes()).toHaveLength(NOTEPAD_MAX_NOTES);
    expect(loadNotepadNotes()[0]?.text).toBe("updated");
  });

  it("enforces the three-note desktop limit with an honest storage-full error", () => {
    const createId = idFactory();
    for (const name of ["One", "Two", "Three"]) {
      expect(saveNotepadNote({ name, text: name }, { createId }).ok).toBe(true);
    }
    const blocked = saveNotepadNote({ name: "Four", text: "overflow" }, { createId });
    expect(blocked).toEqual({
      ok: false,
      code: "storage_full",
      error: NOTEPAD_STORAGE_FULL_ERROR,
    });
    expect(loadNotepadNotes().map((note) => note.name)).toEqual(["One", "Two", "Three"]);
  });

  it("validates note names and rejects duplicate names", () => {
    const createId = idFactory();
    const blank = saveNotepadNote({ name: "   ", text: "hello" }, { createId });
    expect(blank).toMatchObject({ ok: false, code: "invalid_name" });
    const tooLong = saveNotepadNote(
      { name: "a".repeat(NOTEPAD_MAX_NAME_LENGTH + 1), text: "hello" },
      { createId },
    );
    expect(tooLong).toMatchObject({ ok: false, code: "invalid_name" });

    expect(saveNotepadNote({ name: "Ideas", text: "first" }, { createId }).ok).toBe(true);
    const duplicate = saveNotepadNote({ name: "ideas", text: "second" }, { createId });
    expect(duplicate).toMatchObject({ ok: false, code: "name_taken" });
    expect(loadNotepadNotes()).toHaveLength(1);
  });

  it("allows renaming a note to a different name and checks duplicates case-insensitively", () => {
    const createId = idFactory();
    const first = saveNotepadNote({ name: "Alpha", text: "a" }, { createId });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(saveNotepadNote({ name: "Beta", text: "b" }, { createId }).ok).toBe(true);
    const duplicate = saveNotepadNote({ id: first.note.id, name: "BETA", text: "a" }, { createId });
    expect(duplicate).toMatchObject({ ok: false, code: "name_taken" });
  });

  it("rejects notes longer than the maximum length", () => {
    const result = saveNotepadNote(
      { name: "Long note", text: "a".repeat(NOTEPAD_MAX_LENGTH + 1) },
      { createId: idFactory() },
    );
    expect(result).toMatchObject({ ok: false, code: "too_long" });
    expect(loadNotepadNotes()).toEqual([]);
  });

  it("deletes a saved note and reports missing notes", () => {
    const createId = idFactory();
    const saved = saveNotepadNote({ name: "Temporary", text: "hello" }, { createId });
    expect(saved.ok).toBe(true);
    if (!saved.ok) return;
    expect(deleteNotepadNote(saved.note.id)).toEqual({ ok: true });
    expect(loadNotepadNotes()).toEqual([]);
    expect(deleteNotepadNote(saved.note.id)).toMatchObject({ ok: false, code: "not_found" });
  });

  it("reports storage failures instead of pretending to save", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    const result = saveNotepadNote({ name: "Hello", text: "hello" }, { createId: idFactory() });
    expect(result).toMatchObject({ ok: false, code: "failed" });
    expect(error).toHaveBeenCalled();
    setItem.mockRestore();
    error.mockRestore();
  });

  it("discards malformed saved JSON", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    window.localStorage.setItem(NOTEPAD_STORAGE_KEY, "{broken");
    expect(loadNotepadNotes()).toEqual([]);
    expect(window.localStorage.getItem(NOTEPAD_STORAGE_KEY)).toBeNull();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it("discards saved notes that fail validation or exceed the limit", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    window.localStorage.setItem(
      NOTEPAD_STORAGE_KEY,
      JSON.stringify([{ id: 42, name: "", text: 7, updatedAt: -1 }]),
    );
    expect(loadNotepadNotes()).toEqual([]);
    expect(window.localStorage.getItem(NOTEPAD_STORAGE_KEY)).toBeNull();
    expect(warn).toHaveBeenCalled();

    window.localStorage.setItem(
      NOTEPAD_STORAGE_KEY,
      JSON.stringify(
        Array.from({ length: NOTEPAD_MAX_NOTES + 1 }, (_, index) => ({
          id: `note-${index}`,
          name: `Note ${index}`,
          text: "text",
          updatedAt: 1,
        })),
      ),
    );
    expect(loadNotepadNotes()).toEqual([]);
    warn.mockRestore();
  });

  it("migrates a legacy single auto-saved note into a desktop note", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    window.localStorage.setItem(
      NOTEPAD_LEGACY_STORAGE_KEY,
      JSON.stringify({ text: "Old draft", updatedAt: 500 }),
    );
    const notes = loadNotepadNotes();
    expect(notes).toHaveLength(1);
    expect(notes[0]).toMatchObject({ name: "Recovered note", text: "Old draft", updatedAt: 500 });
    expect(window.localStorage.getItem(NOTEPAD_LEGACY_STORAGE_KEY)).toBeNull();
    expect(window.localStorage.getItem(NOTEPAD_STORAGE_KEY)).not.toBeNull();
    expect(loadNotepadNotes()).toEqual(notes);

    window.localStorage.setItem(NOTEPAD_LEGACY_STORAGE_KEY, JSON.stringify({ text: 42 }));
    expect(loadNotepadNotes()).toEqual(notes);
    expect(window.localStorage.getItem(NOTEPAD_LEGACY_STORAGE_KEY)).toBeNull();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it("creates unique note ids", () => {
    expect(createNoteId()).not.toBe(createNoteId());
  });

  it("counts words ignoring surrounding whitespace", () => {
    expect(countNotepadWords("")).toBe(0);
    expect(countNotepadWords("   \n\t ")).toBe(0);
    expect(countNotepadWords("  one  ")).toBe(1);
    expect(countNotepadWords("one two\nthree\tfour")).toBe(4);
  });
});
