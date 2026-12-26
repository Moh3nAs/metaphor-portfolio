import { create } from "zustand";
import {
  deleteNotepadNote,
  loadNotepadNotes,
  saveNotepadNote,
  type NotepadDeleteResult,
  type NotepadNote,
  type NotepadSaveInput,
  type NotepadSaveResult,
} from "@/features/notepad/storage";

export interface NotepadStoreState {
  notes: NotepadNote[];
  saveNote: (input: NotepadSaveInput) => NotepadSaveResult;
  deleteNote: (id: string) => NotepadDeleteResult;
}

function readInitialNotes(): NotepadNote[] {
  if (typeof window === "undefined") return [];
  return loadNotepadNotes();
}

export function getNotepadIconId(noteId: string): string {
  return `note:${noteId}`;
}

export const useNotepadStore = create<NotepadStoreState>()((set) => ({
  notes: readInitialNotes(),
  saveNote: (input) => {
    const result = saveNotepadNote(input);
    if (result.ok) set({ notes: loadNotepadNotes() });
    return result;
  },
  deleteNote: (id) => {
    const result = deleteNotepadNote(id);
    if (result.ok) set({ notes: loadNotepadNotes() });
    return result;
  },
}));
