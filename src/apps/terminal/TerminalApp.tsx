"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { RetroButton } from "@/components/ui/RetroControls";
import { unlockEasterEgg } from "@/features/easter-eggs/unlock";
import {
  executeTerminalCommand,
  type TerminalLine,
  type TerminalTone,
} from "@/features/terminal/engine";
import { useAppReset } from "@/os/runtime/useAppReset";
import { useAppRuntime } from "@/os/runtime/AppRuntimeContext";

const PROMPT = "visitor@mohsen-os:~$";
const MAX_HISTORY = 100;

const SUGGESTIONS = ["help", "about", "projects", "skills", "open resume", "neofetch"] as const;

type TerminalEntry =
  | { id: number; kind: "banner"; lines: TerminalLine[] }
  | { id: number; kind: "command"; command: string; lines: TerminalLine[] };

const INITIAL_ENTRIES: TerminalEntry[] = [
  {
    id: 0,
    kind: "banner",
    lines: [
      { text: "Mohsen OS 98 — Mohsen Shell (mohsen-sh 1.0)", tone: "accent" },
      { text: "A safe, simulated terminal. Nothing here executes real commands.", tone: "muted" },
      { text: "Type 'help' and press Enter, or click a suggestion below." },
    ],
  },
];

const TONE_COLORS: Record<TerminalTone, string | undefined> = {
  default: undefined,
  accent: "var(--code-accent)",
  success: "#7dd3a0",
  warning: "#ffd75e",
  error: "#ff9b9b",
  muted: "#a9bdd1",
};

function Line({ line }: { line: TerminalLine }) {
  if (line.text.length === 0) {
    return <div aria-hidden="true" className="h-[1.2em]" />;
  }
  return (
    <div
      className="whitespace-pre-wrap break-words"
      style={line.tone ? { color: TONE_COLORS[line.tone] } : undefined}
    >
      {line.text}
    </div>
  );
}

/**
 * Terminal: a whitelist-based simulated shell. It reads portfolio content,
 * opens applications through the OS runtime and recognises two easter eggs.
 * There is no eval, no shell, no filesystem access and no network access.
 */
export default function TerminalApp() {
  const runtime = useAppRuntime();
  const [entries, setEntries] = useState<TerminalEntry[]>(INITIAL_ENTRIES);
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);
  const draftRef = useRef("");
  const nextIdRef = useRef(1);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const focusInput = useCallback(() => {
    const inputElement = inputRef.current;
    if (!inputElement) return;
    // Only steal focus for mouse clicks, never when the visitor is selecting text.
    if (window.getSelection()?.toString()) return;
    inputElement.focus();
  }, []);

  useEffect(() => {
    const container = scrollRef.current;
    if (container) container.scrollTop = container.scrollHeight;
  }, [entries]);

  const runCommand = useCallback(
    (raw: string) => {
      const command = raw.trim();
      if (command.length === 0) return;

      const nextHistory = [...history, command].slice(-MAX_HISTORY);
      setHistory(nextHistory);
      setHistoryIndex(null);
      draftRef.current = "";

      const result = executeTerminalCommand(command, {
        openApp: (appId, path) => runtime.openApp(appId, path),
        history,
        unlock: (eggId) => unlockEasterEgg(eggId),
      });

      setEntries((current) => {
        const base = result.clear ? [] : current;
        return [
          ...base,
          { id: nextIdRef.current++, kind: "command", command, lines: result.lines },
        ];
      });
      setInput("");
    },
    [history, runtime],
  );

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      runCommand(input);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (history.length === 0) return;
      if (historyIndex === null) {
        draftRef.current = input;
        const nextIndex = history.length - 1;
        setHistoryIndex(nextIndex);
        setInput(history[nextIndex] ?? "");
      } else if (historyIndex > 0) {
        const nextIndex = historyIndex - 1;
        setHistoryIndex(nextIndex);
        setInput(history[nextIndex] ?? "");
      }
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (historyIndex === null) return;
      if (historyIndex < history.length - 1) {
        const nextIndex = historyIndex + 1;
        setHistoryIndex(nextIndex);
        setInput(history[nextIndex] ?? "");
      } else {
        setHistoryIndex(null);
        setInput(draftRef.current);
      }
    }
  };

  useAppReset(
    "terminal",
    useCallback(() => {
      setEntries(INITIAL_ENTRIES);
      setInput("");
      setHistory([]);
      setHistoryIndex(null);
      draftRef.current = "";
      nextIdRef.current = 1;
    }, []),
  );

  const suggestionButtons = useMemo(
    () =>
      SUGGESTIONS.map((suggestion) => (
        <RetroButton
          key={suggestion}
          compact
          onClick={() => {
            runCommand(suggestion);
            inputRef.current?.focus();
          }}
          aria-label={`Run command: ${suggestion}`}
        >
          {suggestion}
        </RetroButton>
      )),
    [runCommand],
  );

  return (
    <div className="app-page flex h-full min-h-0 flex-col">
      <div
        className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-win-shadow p-1.5 shadow-[0_1px_0_var(--win-highlight)]"
        role="toolbar"
        aria-label="Suggested commands"
      >
        <span className="px-1 text-[11px] font-bold text-win-muted">Try:</span>
        {suggestionButtons}
      </div>

      <div
        ref={scrollRef}
        className="terminal-screen min-h-0 flex-1"
        onClick={focusInput}
        role="log"
        aria-label="Terminal output"
        aria-live="polite"
      >
        {entries.map((entry) =>
          entry.kind === "banner" ? (
            <div key={entry.id} className="mb-3">
              {entry.lines.map((entryLine, index) => (
                <Line key={`${entry.id}-${index}`} line={entryLine} />
              ))}
            </div>
          ) : (
            <div key={entry.id} className="mb-2">
              <div className="whitespace-pre-wrap break-words">
                <span style={{ color: "var(--code-accent)" }}>{PROMPT}</span>{" "}
                <span className="font-bold">{entry.command}</span>
              </div>
              <div>
                {entry.lines.map((entryLine, index) => (
                  <Line key={`${entry.id}-${index}`} line={entryLine} />
                ))}
              </div>
            </div>
          ),
        )}

        <div className="terminal-input-line">
          <label htmlFor="terminal-command" className="sr-only">
            Terminal command
          </label>
          <span aria-hidden="true" style={{ color: "var(--code-accent)" }}>
            {PROMPT}
          </span>
          <input
            ref={inputRef}
            id="terminal-command"
            className="terminal-input"
            type="text"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="send"
            placeholder="type a command…"
            aria-describedby="terminal-help-hint"
          />
        </div>
      </div>

      <div className="file-explorer__status shrink-0">
        <span className="truncate">mohsen-sh 1.0 — simulated, safe interpreter</span>
        <span id="terminal-help-hint" className="hidden shrink-0 text-win-muted sm:inline">
          ↑ / ↓ history · Enter run · help for commands
        </span>
      </div>
    </div>
  );
}
