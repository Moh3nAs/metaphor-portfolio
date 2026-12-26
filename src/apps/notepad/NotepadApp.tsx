"use client";

import { Download, FilePlus2, Save, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { RetroDialog } from "@/components/dialogs/RetroDialog";
import { RetroButton, RetroInput, RetroTextarea } from "@/components/ui/RetroControls";
import { NOTEPAD_STORAGE_FULL_MESSAGE } from "@/content/clippy/messages";
import {
  countNotepadWords,
  NOTEPAD_MAX_LENGTH,
  NOTEPAD_MAX_NAME_LENGTH,
  NOTEPAD_MAX_NOTES,
  NOTEPAD_STORAGE_FULL_ERROR,
} from "@/features/notepad/storage";
import { useAppRuntime } from "@/os/runtime/AppRuntimeContext";
import { useAppReset } from "@/os/runtime/useAppReset";
import { playSystemSound } from "@/os/sound/soundManager";
import { useClippyStore } from "@/stores/clippyStore";
import { useNotepadStore } from "@/stores/notepadStore";

type DiscardAction = "new" | "reset";

function getNoteIdFromPath(path: string): string | null {
  const queryStart = path.indexOf("?");
  if (queryStart === -1) return null;
  const query = path.slice(queryStart + 1).split("#")[0] ?? "";
  return new URLSearchParams(query).get("note");
}

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function buildDownloadName(name: string): string {
  const base = name
    .trim()
    .replace(/[<>:"/\\|?*]+/g, "")
    .trim()
    .replace(/\s+/g, "-");
  return `${base.length > 0 ? base : "mohsen-note"}.txt`;
}

interface InitialNotepadState {
  noteId: string | null;
  name: string;
  text: string;
  savedAt: number | null;
  errorMessage: string | null;
}

function readInitialState(routeNoteId: string | null): InitialNotepadState {
  if (routeNoteId) {
    const note = useNotepadStore.getState().notes.find((entry) => entry.id === routeNoteId);
    if (note) {
      return {
        noteId: note.id,
        name: note.name,
        text: note.text,
        savedAt: note.updatedAt,
        errorMessage: null,
      };
    }
    return {
      noteId: null,
      name: "",
      text: "",
      savedAt: null,
      errorMessage: "That note could not be found on the desktop.",
    };
  }
  return { noteId: null, name: "", text: "", savedAt: null, errorMessage: null };
}

/**
 * Notepad: a plain text editor that saves named notes as files on the desktop.
 * Up to three notes are kept in localStorage; opening Notepad starts a new
 * draft, while saved notes can be opened from their desktop icons or the
 * saved-notes strip. Nothing is sent to a server.
 */
export default function NotepadApp() {
  const runtime = useAppRuntime();
  const routeNoteId = getNoteIdFromPath(runtime.currentPath);
  const notes = useNotepadStore((state) => state.notes);
  const saveNoteToStore = useNotepadStore((state) => state.saveNote);
  const deleteNoteFromStore = useNotepadStore((state) => state.deleteNote);

  const [initialState] = useState(() => readInitialState(routeNoteId));
  const [noteId, setNoteId] = useState<string | null>(initialState.noteId);
  const [name, setName] = useState(initialState.name);
  const [text, setText] = useState(initialState.text);
  const [savedAt, setSavedAt] = useState<number | null>(initialState.savedAt);
  const [dirty, setDirty] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(initialState.errorMessage);

  const [nameDialogOpen, setNameDialogOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [discardAction, setDiscardAction] = useState<DiscardAction | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lastRouteNoteIdRef = useRef<string | null>(routeNoteId);

  // A note can be deleted from its desktop icon while it is open here. Treat
  // that editor state as an empty draft immediately instead of syncing in an effect.
  const isMissingSavedNote = noteId !== null && !notes.some((note) => note.id === noteId);
  const activeNoteId = isMissingSavedNote ? null : noteId;
  const activeName = isMissingSavedNote ? "" : name;
  const activeText = isMissingSavedNote ? "" : text;
  const activeSavedAt = isMissingSavedNote ? null : savedAt;
  const activeDirty = isMissingSavedNote ? false : dirty;
  const activeErrorMessage = isMissingSavedNote ? null : errorMessage;

  const words = useMemo(() => countNotepadWords(activeText), [activeText]);
  const lines = useMemo(
    () => (activeText.length === 0 ? 0 : activeText.split("\n").length),
    [activeText],
  );
  const isAtCapacity = notes.length >= NOTEPAD_MAX_NOTES;
  const isNewDraft = activeNoteId === null && routeNoteId === null;
  const pendingDeleteNote = pendingDeleteId
    ? (notes.find((note) => note.id === pendingDeleteId) ?? null)
    : null;

  const loadRouteNote = useCallback((targetId: string | null) => {
    if (targetId) {
      const note = useNotepadStore.getState().notes.find((entry) => entry.id === targetId);
      if (note) {
        setNoteId(note.id);
        setName(note.name);
        setText(note.text);
        setSavedAt(note.updatedAt);
        setDirty(false);
        setErrorMessage(null);
        return;
      }
      setNoteId(null);
      setName("");
      setText("");
      setSavedAt(null);
      setDirty(false);
      setErrorMessage("That note could not be found on the desktop.");
      return;
    }
    setNoteId(null);
    setName("");
    setText("");
    setSavedAt(null);
    setDirty(false);
    setErrorMessage(null);
  }, []);

  // Follow route changes (for example when a saved desktop note is opened while
  // Notepad is already running).
  useEffect(() => {
    if (lastRouteNoteIdRef.current === routeNoteId) return;
    lastRouteNoteIdRef.current = routeNoteId;
    loadRouteNote(routeNoteId);
  }, [loadRouteNote, routeNoteId]);

  // Drop a stale note query when its note was deleted from the desktop icon.
  useEffect(() => {
    if (!isMissingSavedNote) return;
    lastRouteNoteIdRef.current = null;
    if (routeNoteId !== null) runtime.navigate("/notepad", { replace: true });
  }, [isMissingSavedNote, routeNoteId, runtime]);

  // Opening Notepad for a new draft while the desktop already holds three notes
  // triggers a Clippy reminder instead of silently failing to save later.
  useEffect(() => {
    if (!isNewDraft || !isAtCapacity) return;
    const clippy = useClippyStore.getState();
    if (!clippy.enabled) return;
    clippy.showMessage(NOTEPAD_STORAGE_FULL_MESSAGE);
  }, [isAtCapacity, isNewDraft]);

  const clearStatusForEdit = useCallback(() => {
    setDirty(true);
    setErrorMessage(null);
  }, []);

  const handleChange = (value: string) => {
    if (value.length > NOTEPAD_MAX_LENGTH) {
      setErrorMessage(
        `The note reached the maximum length of ${NOTEPAD_MAX_LENGTH.toLocaleString("en-US")} characters.`,
      );
      return;
    }
    if (isMissingSavedNote) {
      lastRouteNoteIdRef.current = null;
      setNoteId(null);
      setName("");
      setSavedAt(null);
      setText(value);
      setDirty(true);
      setErrorMessage(null);
      return;
    }
    setText(value);
    clearStatusForEdit();
  };

  const requestSave = useCallback(() => {
    if (activeText.length === 0) {
      textareaRef.current?.focus();
      return;
    }
    if (activeNoteId === null) {
      if (notes.length >= NOTEPAD_MAX_NOTES) {
        setErrorMessage(NOTEPAD_STORAGE_FULL_ERROR);
        playSystemSound("error");
        return;
      }
      const takenNames = new Set(notes.map((note) => note.name.toLocaleLowerCase()));
      let suggestion = `Note ${notes.length + 1}`;
      for (let index = 1; index <= NOTEPAD_MAX_NOTES; index += 1) {
        const candidate = `Note ${index}`;
        if (!takenNames.has(candidate.toLocaleLowerCase())) {
          suggestion = candidate;
          break;
        }
      }
      setNameDraft(suggestion);
      setNameError(null);
      setNameDialogOpen(true);
      return;
    }
    const result = saveNoteToStore({ id: activeNoteId, name: activeName, text: activeText });
    if (!result.ok) {
      setErrorMessage(result.error);
      playSystemSound("error");
      return;
    }
    setNoteId(result.note.id);
    setName(result.note.name);
    setSavedAt(result.note.updatedAt);
    setDirty(false);
    setErrorMessage(null);
    playSystemSound("click");
  }, [activeName, activeNoteId, activeText, notes, saveNoteToStore]);

  const closeNameDialog = useCallback(() => {
    setNameDialogOpen(false);
    setNameError(null);
  }, []);

  const handleNameSubmit = useCallback(() => {
    const trimmed = nameDraft.trim();
    if (trimmed.length === 0) {
      setNameError("Enter a name for this note.");
      return;
    }
    const result = saveNoteToStore({ name: trimmed, text: activeText });
    if (!result.ok) {
      setNameError(result.error);
      playSystemSound("error");
      return;
    }
    const saved = result.note;
    setNoteId(saved.id);
    setName(saved.name);
    setText(saved.text);
    setSavedAt(saved.updatedAt);
    setDirty(false);
    setErrorMessage(null);
    setNameDialogOpen(false);
    setNameError(null);
    lastRouteNoteIdRef.current = saved.id;
    playSystemSound("click");
    runtime.navigate(`/notepad?note=${encodeURIComponent(saved.id)}`, { replace: true });
  }, [activeText, nameDraft, runtime, saveNoteToStore]);

  const openSavedNote = useCallback(
    (targetId: string) => {
      const note = useNotepadStore.getState().notes.find((entry) => entry.id === targetId);
      if (!note) return;
      lastRouteNoteIdRef.current = note.id;
      setNoteId(note.id);
      setName(note.name);
      setText(note.text);
      setSavedAt(note.updatedAt);
      setDirty(false);
      setErrorMessage(null);
      runtime.navigate(`/notepad?note=${encodeURIComponent(note.id)}`, { replace: true });
    },
    [runtime],
  );

  const startNewNote = useCallback(() => {
    setNoteId(null);
    setName("");
    setText("");
    setSavedAt(null);
    setDirty(false);
    setErrorMessage(null);
    setDiscardAction(null);
    lastRouteNoteIdRef.current = null;
    if (getNoteIdFromPath(runtime.currentPath) !== null) {
      runtime.navigate("/notepad", { replace: true });
    }
    window.requestAnimationFrame(() => textareaRef.current?.focus());
  }, [runtime]);

  const requestNewNote = useCallback(() => {
    if (activeText.length === 0 && activeNoteId === null) {
      textareaRef.current?.focus();
      return;
    }
    if (activeDirty) {
      setDiscardAction("new");
      return;
    }
    startNewNote();
  }, [activeDirty, activeNoteId, activeText.length, startNewNote]);

  const confirmDiscard = useCallback(() => {
    if (discardAction === null) return;
    if (discardAction === "new") {
      startNewNote();
      return;
    }
    setDiscardAction(null);
    loadRouteNote(routeNoteId);
    window.requestAnimationFrame(() => textareaRef.current?.focus());
  }, [discardAction, loadRouteNote, routeNoteId, startNewNote]);

  const requestDelete = useCallback((targetId: string) => {
    setPendingDeleteId(targetId);
  }, []);

  const confirmDelete = useCallback(() => {
    if (!pendingDeleteId) return;
    const targetId = pendingDeleteId;
    const result = deleteNoteFromStore(targetId);
    if (!result.ok) {
      setErrorMessage(result.error);
      setPendingDeleteId(null);
      return;
    }
    setPendingDeleteId(null);
    playSystemSound("close");
    if (targetId === activeNoteId) {
      setNoteId(null);
      setName("");
      setText("");
      setSavedAt(null);
      setDirty(false);
      setErrorMessage(null);
      lastRouteNoteIdRef.current = null;
      if (getNoteIdFromPath(runtime.currentPath) !== null) {
        runtime.navigate("/notepad", { replace: true });
      }
      window.requestAnimationFrame(() => textareaRef.current?.focus());
    }
  }, [activeNoteId, deleteNoteFromStore, pendingDeleteId, runtime]);

  const handleDownload = () => {
    const blob = new Blob([activeText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = buildDownloadName(activeName);
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "s") {
      event.preventDefault();
      event.stopPropagation();
      requestSave();
      return;
    }
    if (event.key === "Tab" && !event.altKey && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      const element = event.currentTarget;
      const start = element.selectionStart;
      const end = element.selectionEnd;
      const next = `${activeText.slice(0, start)}  ${activeText.slice(end)}`;
      handleChange(next);
      window.requestAnimationFrame(() => {
        element.selectionStart = start + 2;
        element.selectionEnd = start + 2;
      });
    }
  };

  useAppReset(
    "notepad",
    useCallback(() => {
      if (activeDirty) {
        setDiscardAction("reset");
        return;
      }
      loadRouteNote(routeNoteId);
    }, [activeDirty, loadRouteNote, routeNoteId]),
  );

  const statusText =
    activeErrorMessage ??
    (activeDirty
      ? "Unsaved changes"
      : activeSavedAt !== null
        ? `Saved ${formatTime(activeSavedAt)}`
        : "New note — not saved yet");

  return (
    <div className="app-page flex h-full min-h-0 flex-col">
      <div
        className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-win-shadow p-1.5 shadow-[0_1px_0_var(--win-highlight)]"
        role="toolbar"
        aria-label="Notepad actions"
      >
        <RetroButton compact onClick={requestNewNote}>
          <FilePlus2 size={13} aria-hidden="true" />
          New note
        </RetroButton>
        <RetroButton compact onClick={requestSave} disabled={activeText.length === 0}>
          <Save size={13} aria-hidden="true" />
          Save
        </RetroButton>
        {activeNoteId !== null ? (
          <RetroButton compact onClick={() => requestDelete(activeNoteId)}>
            <Trash2 size={13} aria-hidden="true" />
            Delete
          </RetroButton>
        ) : null}
        <RetroButton compact onClick={handleDownload} disabled={activeText.length === 0}>
          <Download size={13} aria-hidden="true" />
          Download .txt
        </RetroButton>
        <span className="ms-auto hidden pe-1 text-[11px] text-win-muted sm:inline">
          Ctrl+S saves · Tab indents
        </span>
      </div>

      {notes.length > 0 ? (
        <div
          className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-win-shadow px-1.5 py-1 shadow-[0_1px_0_var(--win-highlight)]"
          aria-label="Saved desktop notes"
        >
          <span className="text-[11px] font-bold text-win-muted">
            Desktop notes ({notes.length}/{NOTEPAD_MAX_NOTES}):
          </span>
          {notes.map((note) => (
            <span key={note.id} className="inline-flex items-center gap-0.5">
              <RetroButton
                compact
                aria-current={note.id === activeNoteId ? "true" : undefined}
                onClick={() => openSavedNote(note.id)}
              >
                {note.name}
              </RetroButton>
              <RetroButton
                compact
                aria-label={`Delete ${note.name}`}
                onClick={() => requestDelete(note.id)}
              >
                <Trash2 size={11} aria-hidden="true" />
              </RetroButton>
            </span>
          ))}
        </div>
      ) : null}

      <div className="flex min-h-0 flex-1">
        <label htmlFor="notepad-editor" className="sr-only">
          Note text
        </label>
        <RetroTextarea
          ref={textareaRef}
          id="notepad-editor"
          value={activeText}
          spellCheck
          wrap="soft"
          placeholder="Write anything here — interview notes, ideas, a checklist…&#10;&#10;Press Save to give this note a name and keep it on the desktop (up to 3 saved notes)."
          onChange={(event) => handleChange(event.target.value)}
          onKeyDown={handleKeyDown}
          className="min-h-0 w-full flex-1 resize-none font-mono text-[13px] leading-relaxed"
          style={{ boxShadow: "none" }}
        />
      </div>

      <div className="file-explorer__status shrink-0">
        <span role="status" aria-live="polite" className="min-w-0 truncate">
          {statusText}
        </span>
        <span className="flex shrink-0 items-center gap-3 text-win-muted">
          <span>
            {notes.length}/{NOTEPAD_MAX_NOTES} saved
          </span>
          <span>
            {lines} {lines === 1 ? "line" : "lines"}
          </span>
          <span>
            {words} {words === 1 ? "word" : "words"}
          </span>
          <span className="hidden sm:inline">
            {activeText.length.toLocaleString("en-US")} chars
          </span>
        </span>
      </div>

      <RetroDialog
        open={nameDialogOpen}
        title="Save note on desktop"
        onClose={closeNameDialog}
        width={400}
        footer={
          <>
            <RetroButton onClick={closeNameDialog}>Cancel</RetroButton>
            <RetroButton onClick={handleNameSubmit}>Save to desktop</RetroButton>
          </>
        }
      >
        <div className="space-y-2">
          <label htmlFor="notepad-note-name" className="block text-sm font-bold">
            Note name
          </label>
          <p className="text-xs leading-relaxed text-win-muted">
            The note appears on the desktop with this name. You can keep up to{" "}
            {NOTEPAD_MAX_NOTES} saved notes.
          </p>
          <RetroInput
            id="notepad-note-name"
            value={nameDraft}
            maxLength={NOTEPAD_MAX_NAME_LENGTH}
            data-autofocus
            aria-invalid={nameError ? true : undefined}
            aria-describedby={nameError ? "notepad-note-name-error" : undefined}
            onChange={(event) => {
              setNameDraft(event.target.value);
              if (nameError) setNameError(null);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                handleNameSubmit();
              }
            }}
          />
          {nameError ? (
            <p
              id="notepad-note-name-error"
              role="alert"
              className="text-xs font-bold"
              style={{ color: "var(--danger)" }}
            >
              {nameError}
            </p>
          ) : null}
        </div>
      </RetroDialog>

      <RetroDialog
        open={discardAction !== null}
        title="Discard changes?"
        onClose={() => setDiscardAction(null)}
        width={400}
        footer={
          <>
            <RetroButton onClick={() => setDiscardAction(null)} data-autofocus>
              Cancel
            </RetroButton>
            <RetroButton tone="danger" onClick={confirmDiscard}>
              Discard changes
            </RetroButton>
          </>
        }
      >
        <p className="text-sm leading-relaxed">
          This note has changes that have not been saved to the desktop. Discard them?
        </p>
      </RetroDialog>

      <RetroDialog
        open={pendingDeleteNote !== null}
        title="Delete note"
        onClose={() => setPendingDeleteId(null)}
        width={400}
        footer={
          <>
            <RetroButton onClick={() => setPendingDeleteId(null)} data-autofocus>
              Cancel
            </RetroButton>
            <RetroButton tone="danger" onClick={confirmDelete}>
              Delete note
            </RetroButton>
          </>
        }
      >
        <p className="text-sm leading-relaxed">
          Delete “{pendingDeleteNote?.name}” from the desktop? This cannot be undone.
        </p>
      </RetroDialog>
    </div>
  );
}
