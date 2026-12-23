import { z } from "zod";

export const NOTEPAD_STORAGE_KEY = "mohsen-os:notepad:v1";
export const NOTEPAD_MAX_LENGTH = 100_000;

const notepadSchema = z.object({
  text: z.string().max(NOTEPAD_MAX_LENGTH),
  updatedAt: z.number().finite().nonnegative(),
});

export interface NotepadDocument {
  text: string;
  updatedAt: number | null;
}

export type NotepadSaveResult = { ok: true; updatedAt: number } | { ok: false; error: string };

const EMPTY_DOCUMENT: NotepadDocument = { text: "", updatedAt: null };

function getStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch (error) {
    console.warn("[notepad] Browser storage is unavailable.", error);
    return null;
  }
}

/** Loads and validates the saved note. Malformed data is discarded safely. */
export function loadNotepad(): NotepadDocument {
  const storage = getStorage();
  if (!storage) return EMPTY_DOCUMENT;
  let raw: string | null;
  try {
    raw = storage.getItem(NOTEPAD_STORAGE_KEY);
  } catch (error) {
    console.warn("[notepad] Could not read the saved note.", error);
    return EMPTY_DOCUMENT;
  }
  if (raw === null) return EMPTY_DOCUMENT;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    console.warn("[notepad] Saved note is not valid JSON and was discarded.", error);
    storage.removeItem(NOTEPAD_STORAGE_KEY);
    return EMPTY_DOCUMENT;
  }
  const result = notepadSchema.safeParse(parsed);
  if (!result.success) {
    console.warn("[notepad] Saved note failed validation and was discarded.", result.error.issues);
    storage.removeItem(NOTEPAD_STORAGE_KEY);
    return EMPTY_DOCUMENT;
  }
  return { text: result.data.text, updatedAt: result.data.updatedAt };
}

/** Persists the note. Failures are reported rather than silently ignored. */
export function saveNotepad(text: string, now: number = Date.now()): NotepadSaveResult {
  const storage = getStorage();
  if (!storage) {
    return { ok: false, error: "Browser storage is unavailable, so this note cannot be saved." };
  }
  if (text.length > NOTEPAD_MAX_LENGTH) {
    return {
      ok: false,
      error: `The note is too long to save (maximum ${NOTEPAD_MAX_LENGTH.toLocaleString("en-US")} characters).`,
    };
  }
  try {
    storage.setItem(NOTEPAD_STORAGE_KEY, JSON.stringify({ text, updatedAt: now }));
    return { ok: true, updatedAt: now };
  } catch (error) {
    console.error("[notepad] Failed to save the note.", error);
    return {
      ok: false,
      error: "The note could not be saved. Browser storage may be full or blocked.",
    };
  }
}

export function clearNotepad(): NotepadSaveResult {
  const storage = getStorage();
  if (!storage) {
    return { ok: false, error: "Browser storage is unavailable." };
  }
  try {
    storage.removeItem(NOTEPAD_STORAGE_KEY);
    return { ok: true, updatedAt: Date.now() };
  } catch (error) {
    console.error("[notepad] Failed to clear the saved note.", error);
    return { ok: false, error: "The saved note could not be cleared." };
  }
}

export function countNotepadWords(text: string): number {
  const trimmed = text.trim();
  if (trimmed.length === 0) return 0;
  return trimmed.split(/\s+/).length;
}
