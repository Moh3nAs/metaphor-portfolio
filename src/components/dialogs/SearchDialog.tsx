"use client";

import { Search } from "lucide-react";
import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { RetroDialog } from "@/components/dialogs/RetroDialog";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { getQuickSearchResults, searchContent } from "@/features/search/search";
import { useDesktopLauncher } from "@/os/desktop/DesktopLauncherContext";

export interface SearchDialogProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Search across applications, projects, experience entries and skills. The
 * listbox is driven from the input with ArrowUp/ArrowDown/Enter, and every
 * result opens the owning application at the most specific route available.
 */
export function SearchDialog({ open, onClose }: SearchDialogProps) {
  const launcher = useDesktopLauncher();
  const [query, setQuery] = useState("");
  const [highlighted, setHighlighted] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const trimmed = query.trim();
  const results = useMemo(
    () => (trimmed.length > 0 ? searchContent(trimmed) : getQuickSearchResults()),
    [trimmed],
  );

  const openResult = (index: number) => {
    const result = results[index];
    if (!result) return;
    launcher.openApp(result.appId, result.path);
    onClose();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (results.length === 0) return;
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setHighlighted((current) => {
          const next = (current + 1) % results.length;
          listRef.current
            ?.querySelector<HTMLElement>(`#search-option-${next}`)
            ?.scrollIntoView({ block: "nearest" });
          return next;
        });
        break;
      case "ArrowUp":
        event.preventDefault();
        setHighlighted((current) => {
          const next = (current - 1 + results.length) % results.length;
          listRef.current
            ?.querySelector<HTMLElement>(`#search-option-${next}`)
            ?.scrollIntoView({ block: "nearest" });
          return next;
        });
        break;
      case "Home":
        event.preventDefault();
        setHighlighted(0);
        break;
      case "End":
        event.preventDefault();
        setHighlighted(results.length - 1);
        break;
      case "Enter":
        event.preventDefault();
        openResult(highlighted);
        break;
      default:
        break;
    }
  };

  const activeResult = results[highlighted];

  return (
    <RetroDialog
      open={open}
      title="Search"
      onClose={onClose}
      width={560}
      icon={<Search size={14} aria-hidden="true" />}
      footer={
        <p className="me-auto text-xs text-win-muted">
          <kbd className="retro-kbd">↑</kbd> <kbd className="retro-kbd">↓</kbd> to move ·{" "}
          <kbd className="retro-kbd">Enter</kbd> to open · <kbd className="retro-kbd">Esc</kbd> to
          close
        </p>
      }
    >
      <div className="space-y-3">
        <label htmlFor="os-search-input" className="block text-sm font-bold">
          Find applications, projects, experience or skills
        </label>
        <div className="flex items-center gap-2">
          <Search size={16} aria-hidden="true" className="shrink-0" />
          <input
            id="os-search-input"
            type="search"
            className="retro-input"
            placeholder="Try “Next.js”, “projects”, “forms”…"
            value={query}
            autoComplete="off"
            spellCheck={false}
            data-autofocus
            role="combobox"
            aria-expanded={results.length > 0}
            aria-controls="search-results"
            aria-activedescendant={activeResult ? `search-option-${highlighted}` : undefined}
            aria-autocomplete="list"
            onChange={(event) => {
              setQuery(event.target.value);
              setHighlighted(0);
            }}
            onKeyDown={handleKeyDown}
          />
        </div>
        <p className="text-xs text-win-muted" role="status">
          {trimmed.length > 0
            ? `${results.length} result${results.length === 1 ? "" : "s"} for “${trimmed}”`
            : "Quick links"}
        </p>
        <div
          ref={listRef}
          id="search-results"
          role="listbox"
          aria-label={trimmed.length > 0 ? "Search results" : "Quick links"}
          className="retro-panel-inset max-h-72 overflow-y-auto p-1"
        >
          {results.length === 0 ? (
            <p className="p-3 text-sm text-win-muted">
              Nothing matched “{trimmed}”. Try a skill such as “TypeScript”, or an app name such as
              “Paint”.
            </p>
          ) : (
            results.map((result, index) => (
              <button
                key={result.id}
                id={`search-option-${index}`}
                type="button"
                role="option"
                aria-selected={highlighted === index}
                tabIndex={-1}
                className="flex w-full items-center gap-3 px-2 py-1.5 text-start text-sm"
                style={
                  highlighted === index
                    ? { background: "var(--accent)", color: "var(--accent-text)" }
                    : undefined
                }
                onPointerEnter={() => setHighlighted(index)}
                onClick={() => openResult(index)}
              >
                <PixelIcon name={result.icon} size={24} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{result.title}</span>
                  <span className="block truncate text-xs opacity-80">{result.description}</span>
                </span>
                <span className="shrink-0 text-[11px] opacity-75">{result.group}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </RetroDialog>
  );
}
