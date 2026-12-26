import { z } from "zod";

export const NOTEPAD_STORAGE_KEY = "mohsen-os:notepad:v2";
export const NOTEPAD_LEGACY_STORAGE_KEY = "mohsen-os:notepad:v1";
export const NOTEPAD_MAX_NOTES = 3;
export const NOTEPAD_MAX_LENGTH = 100_000;
export const NOTEPAD_MAX_NAME_LENGTH = 36;
export const NOTEPAD_STORAGE_FULL_ERROR = `Storage is full: you can keep up to ${NOTEPAD_MAX_NOTES} saved notes on the desktop. Delete one to save this note.`;

const notepadNoteSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().trim().min(1).max(NOTEPAD_MAX_NAME_LENGTH),
  text: z.string().max(NOTEPAD_MAX_LENGTH),
  updatedAt: z.number().finite().nonnegative(),
});

const notepadNotesSchema = z.array(notepadNoteSchema).max(NOTEPAD_MAX_NOTES);

const legacyNotepadSchema = z.object({
  text: z.string().max(NOTEPAD_MAX_LENGTH),
  updatedAt: z.number().finite().nonnegative(),
});

export interface NotepadNote {
  id: string;
  name: string;
  text: string;
  updatedAt: number;
}

export interface NotepadSaveInput {
  /** Updates an existing saved note when provided; otherwise creates a new one. */
  id?: string | null;
  name: string;
  text: string;
}

export type NotepadErrorCode =
  | "unavailable"
  | "invalid_name"
  | "name_taken"
  | "too_long"
  | "storage_full"
  | "not_found"
  | "failed";

export type NotepadSaveResult =
  | { ok: true; note: NotepadNote }
  | { ok: false; code: NotepadErrorCode; error: string };

export type NotepadDeleteResult =
  | { ok: true }
  | { ok: false; code: NotepadErrorCode; error: string };

export interface NotepadStorageOptions {
  now?: number;
  createId?: () => string;
}

function getStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch (error) {
    console.warn("[notepad] Browser storage is unavailable.", error);
    return null;
  }
}

export function createNoteId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `note-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function storageWriteFailure(error: string): NotepadSaveResult {
  console.error("[notepad] Failed to write saved notes.", error);
  return { ok: false, code: "failed", error };
}

function writeNotes(storage: Storage, notes: NotepadNote[]): { ok: true } | { ok: false; error: string } {
  try {
    storage.setItem(NOTEPAD_STORAGE_KEY, JSON.stringify(notes));
    return { ok: true };
  } catch (error) {
    console.error("[notepad] Failed to save notes.", error);
    return { ok: false, error: "The note could not be saved. Browser storage may be full or blocked." };
  }
}

/**
 * Migrates the old single auto-saved draft into the first named desktop note
 * so existing visitors do not lose text when the storage format changes.
 */
function migrateLegacyNote(storage: Storage): NotepadNote[] {
  let raw: string | null;
  try {
    raw = storage.getItem(NOTEPAD_LEGACY_STORAGE_KEY);
  } catch (error) {
    console.warn("[notepad] Could not read the legacy note.", error);
    return [];
  }
  if (raw === null) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    console.warn("[notepad] Legacy note is not valid JSON and was discarded.", error);
    try {
      storage.removeItem(NOTEPAD_LEGACY_STORAGE_KEY);
    } catch (removeError) {
      console.warn("[notepad] Could not remove the invalid legacy note.", removeError);
    }
    return [];
  }
  const result = legacyNotepadSchema.safeParse(parsed);
  if (!result.success) {
    console.warn("[notepad] Legacy note failed validation and was discarded.", result.error.issues);
    try {
      storage.removeItem(NOTEPAD_LEGACY_STORAGE_KEY);
    } catch (removeError) {
      console.warn("[notepad] Could not remove the invalid legacy note.", removeError);
    }
    return [];
  }
  if (result.data.text.length === 0) {
    try {
      storage.removeItem(NOTEPAD_LEGACY_STORAGE_KEY);
    } catch (removeError) {
      console.warn("[notepad] Could not remove the empty legacy note.", removeError);
    }
    return [];
  }
  const migrated: NotepadNote = {
    id: createNoteId(),
    name: "Recovered note",
    text: result.data.text,
    updatedAt: result.data.updatedAt,
  };
  const written = writeNotes(storage, [migrated]);
  if (!written.ok) return [];
  try {
    storage.removeItem(NOTEPAD_LEGACY_STORAGE_KEY);
  } catch (error) {
    console.warn("[notepad] Could not remove the legacy note after migration.", error);
  }
  return [migrated];
}

/** Loads and validates saved desktop notes. Malformed data is discarded safely. */
export function loadNotepadNotes(): NotepadNote[] {
  const storage = getStorage();
  if (!storage) return [];
  let raw: string | null;
  try {
    raw = storage.getItem(NOTEPAD_STORAGE_KEY);
  } catch (error) {
    console.warn("[notepad] Could not read saved notes.", error);
    return [];
  }
  if (raw === null) return migrateLegacyNote(storage);
  // Once the v2 list exists, any leftover v1 draft is stale and removed.
  try {
    if (storage.getItem(NOTEPAD_LEGACY_STORAGE_KEY) !== null) {
      console.warn("[notepad] Removed a stale legacy note draft.");
      storage.removeItem(NOTEPAD_LEGACY_STORAGE_KEY);
    }
  } catch (error) {
    console.warn("[notepad] Could not clear the stale legacy note.", error);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    console.warn("[notepad] Saved notes are not valid JSON and were discarded.", error);
    try {
      storage.removeItem(NOTEPAD_STORAGE_KEY);
    } catch (removeError) {
      console.warn("[notepad] Could not remove invalid saved notes.", removeError);
    }
    return [];
  }
  const result = notepadNotesSchema.safeParse(parsed);
  if (!result.success) {
    console.warn("[notepad] Saved notes failed validation and were discarded.", result.error.issues);
    try {
      storage.removeItem(NOTEPAD_STORAGE_KEY);
    } catch (removeError) {
      console.warn("[notepad] Could not remove invalid saved notes.", removeError);
    }
    return [];
  }
  return result.data;
}

function validateNoteName(
  name: string,
): { ok: true; name: string } | { ok: false; code: NotepadErrorCode; error: string } {
  const trimmed = name.trim();
  if (trimmed.length === 0) {
    return { ok: false, code: "invalid_name", error: "Enter a name for this note." };
  }
  if (trimmed.length > NOTEPAD_MAX_NAME_LENGTH) {
    return {
      ok: false,
      code: "invalid_name",
      error: `The note name is too long (maximum ${NOTEPAD_MAX_NAME_LENGTH} characters).`,
    };
  }
  return { ok: true, name: trimmed };
}

/** Creates or updates a saved desktop note, enforcing the three-note limit. */
export function saveNotepadNote(
  input: NotepadSaveInput,
  options: NotepadStorageOptions = {},
): NotepadSaveResult {
  const storage = getStorage();
  if (!storage) {
    return {
      ok: false,
      code: "unavailable",
      error: "Browser storage is unavailable, so this note cannot be saved.",
    };
  }
  const nameResult = validateNoteName(input.name);
  if (!nameResult.ok) return nameResult;
  if (input.text.length > NOTEPAD_MAX_LENGTH) {
    return {
      ok: false,
      code: "too_long",
      error: `The note is too long to save (maximum ${NOTEPAD_MAX_LENGTH.toLocaleString("en-US")} characters).`,
    };
  }

  const notes = loadNotepadNotes();
  const name = nameResult.name;
  const existingIndex = input.id ? notes.findIndex((note) => note.id === input.id) : -1;
  const duplicate = notes.some(
    (note) => note.id !== input.id && note.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
  );
  if (duplicate) {
    return {
      ok: false,
      code: "name_taken",
      error: `You already have a note named “${name}”. Choose another name.`,
    };
  }
  const now = options.now ?? Date.now();
  let saved: NotepadNote;
  let nextNotes: NotepadNote[];

  if (existingIndex >= 0) {
    const current = notes[existingIndex];
    if (!current) {
      return { ok: false, code: "not_found", error: "That note could not be found on the desktop." };
    }
    saved = { ...current, name, text: input.text, updatedAt: now };
    nextNotes = notes.map((note, index) => (index === existingIndex ? saved : note));
  } else {
    if (notes.length >= NOTEPAD_MAX_NOTES) {
      return {
        ok: false,
        code: "storage_full",
        error: NOTEPAD_STORAGE_FULL_ERROR,
      };
    }
    const createId = options.createId ?? createNoteId;
    let id = createId();
    if (notes.some((note) => note.id === id)) id = `${id}-${notes.length + 1}`;
    saved = { id, name, text: input.text, updatedAt: now };
    nextNotes = [...notes, saved];
  }

  const written = writeNotes(storage, nextNotes);
  if (!written.ok) return storageWriteFailure(written.error);
  return { ok: true, note: saved };
}

/** Removes a saved desktop note. */
export function deleteNotepadNote(id: string): NotepadDeleteResult {
  const storage = getStorage();
  if (!storage) {
    return { ok: false, code: "unavailable", error: "Browser storage is unavailable." };
  }
  const notes = loadNotepadNotes();
  if (!notes.some((note) => note.id === id)) {
    return { ok: false, code: "not_found", error: "That note no longer exists on the desktop." };
  }
  const written = writeNotes(
    storage,
    notes.filter((note) => note.id !== id),
  );
  if (!written.ok) {
    console.error("[notepad] Failed to delete the note.", written.error);
    return {
      ok: false,
      code: "failed",
      error: "The note could not be deleted. Browser storage may be full or blocked.",
    };
  }
  return { ok: true };
}

export function countNotepadWords(text: string): number {
  const trimmed = text.trim();
  if (trimmed.length === 0) return 0;
  return trimmed.split(/\s+/).length;
}
