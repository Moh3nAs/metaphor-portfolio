"use client";

import { Download, FilePlus2, Save } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { RetroDialog } from "@/components/dialogs/RetroDialog";
import { RetroButton, RetroTextarea } from "@/components/ui/RetroControls";
import {
  clearNotepad,
  countNotepadWords,
  loadNotepad,
  NOTEPAD_MAX_LENGTH,
  saveNotepad,
} from "@/features/notepad/storage";
import { useAppReset } from "@/os/runtime/useAppReset";
import { playSystemSound } from "@/os/sound/soundManager";

const AUTOSAVE_DELAY_MS = 600;

type SaveStatus =
  | { kind: "idle" }
  | { kind: "dirty" }
  | { kind: "saved"; at: number }
  | { kind: "error"; message: string };

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function buildDownloadName(now: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `mohsen-note-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}.txt`;
}

/**
 * Notepad: a real local note editor. The note is validated, auto-saved to
 * localStorage while typing and can be exported as a .txt file. Nothing is
 * sent to a server.
 */
function createInitialDraft(): { text: string; status: SaveStatus } {
  const doc = loadNotepad();
  return {
    text: doc.text,
    status: doc.updatedAt !== null ? { kind: "saved", at: doc.updatedAt } : { kind: "idle" },
  };
}

export default function NotepadApp() {
  const [initialDraft] = useState(createInitialDraft);
  const [text, setText] = useState(initialDraft.text);
  const [status, setStatus] = useState<SaveStatus>(initialDraft.status);
  const [confirmClear, setConfirmClear] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const words = useMemo(() => countNotepadWords(text), [text]);
  const lines = useMemo(() => (text.length === 0 ? 0 : text.split("\n").length), [text]);

  const persistNow = useCallback((value: string, announce = false) => {
    const result = saveNotepad(value);
    if (result.ok) {
      setStatus({ kind: "saved", at: result.updatedAt });
      if (announce) playSystemSound("click");
      return true;
    }
    setStatus({ kind: "error", message: result.error });
    return false;
  }, []);

  // Debounced auto-save while the user types.
  useEffect(() => {
    if (status.kind !== "dirty") return;
    const timer = window.setTimeout(() => {
      persistNow(text);
    }, AUTOSAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [persistNow, status.kind, text]);

  const handleChange = (value: string) => {
    if (value.length > NOTEPAD_MAX_LENGTH) {
      setStatus({
        kind: "error",
        message: `The note reached the maximum length of ${NOTEPAD_MAX_LENGTH.toLocaleString("en-US")} characters.`,
      });
      return;
    }
    setText(value);
    setStatus({ kind: "dirty" });
  };

  const handleClear = useCallback(() => {
    setConfirmClear(false);
    const result = clearNotepad();
    if (!result.ok) {
      setStatus({ kind: "error", message: result.error });
      return;
    }
    setText("");
    setStatus({ kind: "idle" });
    playSystemSound("close");
    textareaRef.current?.focus();
  }, []);

  const requestClear = useCallback(() => {
    if (text.length === 0) {
      textareaRef.current?.focus();
      return;
    }
    setConfirmClear(true);
  }, [text.length]);

  const handleDownload = () => {
    const now = new Date();
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = buildDownloadName(now);
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "s") {
      event.preventDefault();
      event.stopPropagation();
      persistNow(text, true);
      return;
    }
    if (event.key === "Tab" && !event.altKey && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      const element = event.currentTarget;
      const start = element.selectionStart;
      const end = element.selectionEnd;
      const next = `${text.slice(0, start)}  ${text.slice(end)}`;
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
      if (text.length > 0) setConfirmClear(true);
    }, [text.length]),
  );

  const statusText =
    status.kind === "saved"
      ? `Saved ${formatTime(status.at)}`
      : status.kind === "dirty"
        ? "Saving…"
        : status.kind === "error"
          ? status.message
          : "Saved automatically in this browser";

  return (
    <div className="app-page flex h-full min-h-0 flex-col">
      <div
        className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-win-shadow p-1.5 shadow-[0_1px_0_var(--win-highlight)]"
        role="toolbar"
        aria-label="Notepad actions"
      >
        <RetroButton compact onClick={requestClear}>
          <FilePlus2 size={13} aria-hidden="true" />
          New note
        </RetroButton>
        <RetroButton compact onClick={() => persistNow(text, true)}>
          <Save size={13} aria-hidden="true" />
          Save
        </RetroButton>
        <RetroButton compact onClick={handleDownload} disabled={text.length === 0}>
          <Download size={13} aria-hidden="true" />
          Download .txt
        </RetroButton>
        <span className="ms-auto hidden pe-1 text-[11px] text-win-muted sm:inline">
          Ctrl+S saves · Tab indents
        </span>
      </div>

      <div className="flex min-h-0 flex-1">
        <label htmlFor="notepad-editor" className="sr-only">
          Note text
        </label>
        <RetroTextarea
          ref={textareaRef}
          id="notepad-editor"
          value={text}
          spellCheck
          wrap="soft"
          placeholder="Write anything here — interview notes, ideas, a checklist…&#10;&#10;It saves automatically in this browser and stays here when you close the window or refresh the page."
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
            {lines} {lines === 1 ? "line" : "lines"}
          </span>
          <span>
            {words} {words === 1 ? "word" : "words"}
          </span>
          <span className="hidden sm:inline">
            {text.length.toLocaleString("en-US")} chars
          </span>
        </span>
      </div>

      <RetroDialog
        open={confirmClear}
        title="New note"
        onClose={() => setConfirmClear(false)}
        width={400}
        footer={
          <>
            <RetroButton onClick={() => setConfirmClear(false)} data-autofocus>
              Cancel
            </RetroButton>
            <RetroButton tone="danger" onClick={handleClear}>
              Clear the note
            </RetroButton>
          </>
        }
      >
        <p className="text-sm leading-relaxed">
          This clears the current note from this browser. It cannot be undone, so download a copy
          first if you want to keep it.
        </p>
      </RetroDialog>
    </div>
  );
}
