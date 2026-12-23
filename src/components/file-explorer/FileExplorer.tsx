"use client";

import { FolderOpen } from "lucide-react";
import type { KeyboardEvent, ReactNode } from "react";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { cx } from "@/lib/cx";
import type { PixelIconName } from "@/types/app";

export type ExplorerItemKind = "folder" | "app" | "file" | "shortcut";

export interface ExplorerItem {
  id: string;
  name: string;
  description: string;
  icon: PixelIconName;
  kind: ExplorerItemKind;
  meta?: string;
  badge?: string;
}

export interface FileExplorerProps {
  items: ExplorerItem[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onOpen: (item: ExplorerItem) => void;
  address: string[];
  ariaLabel: string;
  view?: "icons" | "details";
  sidebar?: ReactNode;
  statusHint?: string;
  headerActions?: ReactNode;
  emptyMessage?: string;
}

const KIND_LABEL: Record<ExplorerItemKind, string> = {
  folder: "Folder",
  app: "Application",
  file: "File",
  shortcut: "Shortcut",
};

export function FileItem({
  item,
  selected,
  view,
  onSelect,
  onOpen,
  optionId,
}: {
  item: ExplorerItem;
  selected: boolean;
  view: "icons" | "details";
  onSelect: () => void;
  onOpen: () => void;
  optionId: string;
}) {
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      onOpen();
    }
  };

  if (view === "details") {
    return (
      <button
        type="button"
        id={optionId}
        role="option"
        aria-selected={selected}
        onClick={onSelect}
        onDoubleClick={onOpen}
        onKeyDown={handleKeyDown}
        className={cx(
          "grid w-full grid-cols-[minmax(120px,1.1fr)_90px_minmax(120px,1.6fr)] items-center gap-2 px-2 py-1.5 text-start text-xs",
          selected ? "bg-win-accent text-win-accent-text" : "text-win-text hover:bg-win-light",
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          <PixelIcon name={item.icon} size={20} />
          <span className="truncate font-bold">{item.name}</span>
        </span>
        <span className="truncate opacity-80">{KIND_LABEL[item.kind]}</span>
        <span className="truncate opacity-90">{item.meta ?? item.description}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      id={optionId}
      role="option"
      aria-selected={selected}
      onClick={onSelect}
      onDoubleClick={onOpen}
      onKeyDown={handleKeyDown}
      className={cx(
        "flex w-[104px] flex-col items-center gap-1.5 p-2 text-center text-xs",
        selected ? "bg-win-accent text-win-accent-text" : "text-win-text hover:bg-win-light",
      )}
    >
      <span className="relative">
        <PixelIcon name={item.icon} size={42} />
        {item.badge ? (
          <span className="retro-badge absolute -right-5 -top-1 px-1 py-0 text-[9px]">
            {item.badge}
          </span>
        ) : null}
      </span>
      <span className="line-clamp-2 break-words leading-tight">{item.name}</span>
    </button>
  );
}

export function FolderView({
  items,
  selectedId,
  onSelect,
  onOpen,
  view,
  ariaLabel,
  emptyMessage = "This folder is empty.",
}: {
  items: ExplorerItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onOpen: (item: ExplorerItem) => void;
  view: "icons" | "details";
  ariaLabel: string;
  emptyMessage?: string;
}) {
  if (items.length === 0) {
    return (
      <div className="flex h-full min-h-40 items-center justify-center p-6 text-center text-sm text-win-muted">
        {emptyMessage}
      </div>
    );
  }

  if (view === "details") {
    return (
      <div role="listbox" aria-label={ariaLabel} className="min-w-[420px]">
        <div
          aria-hidden="true"
          className="grid grid-cols-[minmax(120px,1.1fr)_90px_minmax(120px,1.6fr)] gap-2 border-b border-win-shadow px-2 pb-1 text-[11px] font-bold"
        >
          <span>Name</span>
          <span>Type</span>
          <span>Description</span>
        </div>
        {items.map((item) => (
          <FileItem
            key={item.id}
            item={item}
            selected={selectedId === item.id}
            view="details"
            onSelect={() => onSelect(item.id)}
            onOpen={() => onOpen(item)}
            optionId={`explorer-option-${item.id}`}
          />
        ))}
      </div>
    );
  }

  return (
    <div role="listbox" aria-label={ariaLabel} className="flex flex-wrap content-start gap-1">
      {items.map((item) => (
        <FileItem
          key={item.id}
          item={item}
          selected={selectedId === item.id}
          view="icons"
          onSelect={() => onSelect(item.id)}
          onOpen={() => onOpen(item)}
          optionId={`explorer-option-${item.id}`}
        />
      ))}
    </div>
  );
}

/**
 * Reusable file-explorer shell. Applications provide items and handlers; the
 * component owns the layout, selection affordances and touch-friendly Open
 * button in the status bar.
 */
export function FileExplorer({
  items,
  selectedId,
  onSelect,
  onOpen,
  address,
  ariaLabel,
  view = "icons",
  sidebar,
  statusHint,
  headerActions,
  emptyMessage,
}: FileExplorerProps) {
  const selected = items.find((item) => item.id === selectedId) ?? null;

  return (
    <div className="file-explorer">
      <div className="file-explorer__menu">
        <span aria-hidden="true">File</span>
        <span aria-hidden="true">Edit</span>
        <span aria-hidden="true">View</span>
        <span aria-hidden="true">Help</span>
        {headerActions ? <span className="ms-auto flex items-center gap-1">{headerActions}</span> : null}
      </div>
      <div className="file-explorer__address">
        <span className="font-bold">Address</span>
        <span className="bevel-field flex h-6 min-w-0 flex-1 items-center gap-1 px-2 font-mono text-[11px]">
          <FolderOpen size={13} aria-hidden="true" />
          <span className="truncate">{address.join(" \\ ")}</span>
        </span>
      </div>
      <div className="file-explorer__body">
        {sidebar ? <aside className="file-explorer__sidebar">{sidebar}</aside> : null}
        <div
          className="file-explorer__main"
          onClick={(event) => {
            if (event.target === event.currentTarget) onSelect(null);
          }}
        >
          <FolderView
            items={items}
            selectedId={selectedId}
            onSelect={onSelect}
            onOpen={onOpen}
            view={view}
            ariaLabel={ariaLabel}
            emptyMessage={emptyMessage}
          />
        </div>
      </div>
      <div className="file-explorer__status">
        <span className="min-w-0 flex-1 truncate">
          {selected ? selected.description : (statusHint ?? `${items.length} object(s)`)}
        </span>
        <button
          type="button"
          className="retro-btn retro-btn--compact shrink-0"
          disabled={!selected}
          onClick={() => {
            if (selected) onOpen(selected);
          }}
        >
          Open
        </button>
      </div>
    </div>
  );
}
