"use client";

import { FolderOpen, Pencil, Trash2, Undo2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { RetroDialog } from "@/components/dialogs/RetroDialog";
import { ContextMenu, type ContextMenuItem } from "@/components/menus/ContextMenu";
import { RetroButton } from "@/components/ui/RetroControls";
import { PixelIcon } from "@/components/ui/PixelIcon";
import {
  clampIconPosition,
  getDefaultIconPosition,
  getGridCellKey,
  getGridCellPosition,
  getGridDimensions,
  getNearestGridCell,
  getVisibleDesktopIcons,
  resolveIconGridLayout,
  type DesktopIconDefinition,
  type GridCell,
  type IconPoint,
} from "@/config/desktop-icons";
import { getUndeletableIconMessage } from "@/content/clippy/messages";
import { useElementSize } from "@/hooks/useElementSize";
import { cx } from "@/lib/cx";
import { useDesktopLauncher } from "@/os/desktop/DesktopLauncherContext";
import { playSystemSound } from "@/os/sound/soundManager";
import { useClippyStore } from "@/stores/clippyStore";
import { useDesktopStore } from "@/stores/desktopStore";
import { getNotepadIconId, useNotepadStore } from "@/stores/notepadStore";
import { notify } from "@/stores/notificationStore";

interface DesktopIconItem extends DesktopIconDefinition {
  noteId: string | null;
}

interface IconPointerSession {
  id: string;
  pointerId: number;
  pointerType: string;
  startX: number;
  startY: number;
  origin: IconPoint;
  moved: boolean;
  lastPosition: IconPoint;
}

interface DesktopIconsProps {
  selectedId: string | null;
  onSelectedChange: (id: string | null) => void;
}

const DRAG_THRESHOLD = 4;

export function DesktopIcons({ selectedId, onSelectedChange }: DesktopIconsProps) {
  const positions = useDesktopStore((state) => state.positions);
  const labels = useDesktopStore((state) => state.labels);
  const unlockedEggs = useDesktopStore((state) => state.unlockedEggs);
  const refreshNonce = useDesktopStore((state) => state.refreshNonce);
  const renameIcon = useDesktopStore((state) => state.renameIcon);
  const notes = useNotepadStore((state) => state.notes);
  const launcher = useDesktopLauncher();
  const [layerRef, layerSize] = useElementSize<HTMLDivElement>();

  const [menu, setMenu] = useState<{ x: number; y: number; iconId: string } | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [dragPreview, setDragPreview] = useState<{ id: string; position: IconPoint } | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [notePendingDelete, setNotePendingDelete] = useState<{ id: string; name: string } | null>(
    null,
  );

  const pointerSessionRef = useRef<IconPointerSession | null>(null);
  const suppressClickRef = useRef(false);
  const iconRefs = useRef(new Map<string, HTMLButtonElement>());
  const focusAfterRenameRef = useRef<string | null>(null);

  const visibleIcons = useMemo<DesktopIconItem[]>(
    () => [
      ...getVisibleDesktopIcons(unlockedEggs).map((icon) => ({ ...icon, noteId: null })),
      ...notes.map<DesktopIconItem>((note) => ({
        id: getNotepadIconId(note.id),
        appId: "notepad",
        route: `/notepad?note=${encodeURIComponent(note.id)}`,
        label: note.name,
        icon: "notepad",
        system: false,
        renamable: false,
        requiresEgg: null,
        noteId: note.id,
      })),
    ],
    [notes, unlockedEggs],
  );
  const viewport = useMemo(
    () =>
      layerSize.width > 0 && layerSize.height > 0
        ? { width: layerSize.width, height: layerSize.height }
        : { width: 1024, height: 680 },
    [layerSize.height, layerSize.width],
  );
  const layout = useMemo(
    () =>
      resolveIconGridLayout(
        visibleIcons.map((icon) => icon.id),
        positions,
        viewport.width,
        viewport.height,
      ),
    [positions, viewport.height, viewport.width, visibleIcons],
  );
  const previewCell =
    dragPreview && dragPreview.id !== "recycle-bin"
      ? getNearestGridCell(dragPreview.position, viewport.width, viewport.height)
      : null;
  const recycledBinCell = layout.cells["recycle-bin"];
  const isDraggingOverRecycleBin =
    previewCell !== null &&
    recycledBinCell !== undefined &&
    getGridCellKey(previewCell) === getGridCellKey(recycledBinCell);

  // Brief visual pulse when the desktop is refreshed from the context menu.
  useEffect(() => {
    if (refreshNonce === 0) return;
    let clearTimer = 0;
    const frame = window.requestAnimationFrame(() => {
      setRefreshing(true);
      clearTimer = window.setTimeout(() => setRefreshing(false), 240);
    });
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(clearTimer);
    };
  }, [refreshNonce]);

  useEffect(() => {
    if (renamingId !== null) return;
    const targetId = focusAfterRenameRef.current;
    if (!targetId) return;
    focusAfterRenameRef.current = null;
    iconRefs.current.get(targetId)?.focus();
  }, [renamingId]);

  const getIconPosition = useCallback(
    (icon: DesktopIconDefinition, index: number): IconPoint => {
      if (dragPreview?.id === icon.id) return dragPreview.position;
      return layout.positions[icon.id] ?? getDefaultIconPosition(index, viewport.height);
    },
    [dragPreview, layout.positions, viewport.height],
  );

  const getIconLabel = useCallback(
    (icon: DesktopIconDefinition): string => labels[icon.id] ?? icon.label,
    [labels],
  );

  const openIcon = useCallback(
    (icon: DesktopIconDefinition) => {
      launcher.openApp(icon.appId, icon.route);
    },
    [launcher],
  );

  const startRename = useCallback(
    (icon: DesktopIconDefinition) => {
      if (!icon.renamable) return;
      setRenameDraft(getIconLabel(icon));
      setRenamingId(icon.id);
    },
    [getIconLabel],
  );

  const cancelRename = useCallback((iconId: string) => {
    focusAfterRenameRef.current = iconId;
    setRenamingId(null);
  }, []);

  const commitRename = useCallback(
    (icon: DesktopIconDefinition) => {
      const nextLabel = renameDraft.trim();
      if (nextLabel.length > 0) renameIcon(icon.id, nextLabel);
      focusAfterRenameRef.current = icon.id;
      setRenamingId(null);
    },
    [renameDraft, renameIcon],
  );

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>, icon: DesktopIconDefinition, index: number) => {
      if (event.button !== 0) return;
      event.stopPropagation();
      suppressClickRef.current = false;
      onSelectedChange(icon.id);
      if (renamingId === icon.id) return;
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch (error) {
        console.warn("[desktop] Pointer capture unavailable; drag cancelled.", error);
        return;
      }
      const origin = getIconPosition(icon, index);
      pointerSessionRef.current = {
        id: icon.id,
        pointerId: event.pointerId,
        pointerType: event.pointerType,
        startX: event.clientX,
        startY: event.clientY,
        origin,
        moved: false,
        lastPosition: origin,
      };
    },
    [getIconPosition, onSelectedChange, renamingId],
  );

  const tryPlaceIcon = useCallback(
    (icon: DesktopIconItem, targetCell: GridCell): boolean => {
      const targetKey = getGridCellKey(targetCell);
      const originCell = layout.cells[icon.id];
      if (originCell && getGridCellKey(originCell) === targetKey) return true;

      const recycleBinCell = layout.cells["recycle-bin"];
      if (
        icon.id !== "recycle-bin" &&
        recycleBinCell &&
        targetKey === getGridCellKey(recycleBinCell)
      ) {
        if (icon.noteId) {
          setNotePendingDelete({ id: icon.noteId, name: getIconLabel(icon) });
          return false;
        }
        const label = getIconLabel(icon);
        const clippy = useClippyStore.getState();
        if (clippy.enabled) clippy.showMessage(getUndeletableIconMessage(icon.id, label));
        notify({
          title: "Can't delete this icon",
          message: `"${label}" is a main desktop icon and can't be removed. Only saved notes can be moved to the Recycle Bin.`,
          tone: "error",
        });
        playSystemSound("error");
        return false;
      }

      const occupantId = layout.cellOwners[targetKey];
      if (occupantId && occupantId !== icon.id) {
        notify({
          title: "Grid spot taken",
          message: "Icons snap to the desktop grid and can't overlap. Pick an empty spot.",
          tone: "warning",
        });
        playSystemSound("error");
        return false;
      }

      useDesktopStore.getState().setIconPosition(icon.id, getGridCellPosition(targetCell), {
        width: viewport.width,
        height: viewport.height,
      });
      return true;
    },
    [getIconLabel, layout, viewport.height, viewport.width],
  );

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      const session = pointerSessionRef.current;
      if (!session || session.pointerId !== event.pointerId) return;
      const dx = event.clientX - session.startX;
      const dy = event.clientY - session.startY;
      if (!session.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      session.moved = true;
      const next = clampIconPosition(
        { x: session.origin.x + dx, y: session.origin.y + dy },
        viewport.width,
        viewport.height,
      );
      session.lastPosition = next;
      setDragPreview({ id: session.id, position: next });
    },
    [viewport.height, viewport.width],
  );

  const endPointerSession = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>, icon: DesktopIconItem, cancelled: boolean) => {
      const session = pointerSessionRef.current;
      if (!session || session.pointerId !== event.pointerId) return;
      pointerSessionRef.current = null;
      try {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
      } catch (error) {
        console.warn("[desktop] Could not release pointer capture.", error);
      }
      setDragPreview(null);

      if (session.moved) {
        if (!cancelled) {
          tryPlaceIcon(
            icon,
            getNearestGridCell(session.lastPosition, viewport.width, viewport.height),
          );
        }
        suppressClickRef.current = true;
        return;
      }

      // Touch users do not have a reliable double-click, so a tap opens.
      if (!cancelled && session.pointerType === "touch") {
        suppressClickRef.current = true;
        openIcon(icon);
      }
    },
    [openIcon, tryPlaceIcon, viewport.height, viewport.width],
  );

  const handleIconClick = useCallback(
    (icon: DesktopIconDefinition) => {
      if (suppressClickRef.current) {
        suppressClickRef.current = false;
        return;
      }
      onSelectedChange(icon.id);
    },
    [onSelectedChange],
  );

  const handleIconDoubleClick = useCallback(
    (icon: DesktopIconDefinition) => {
      if (suppressClickRef.current) return;
      openIcon(icon);
    },
    [openIcon],
  );

  const openIconMenuAt = useCallback(
    (icon: DesktopIconDefinition, x: number, y: number) => {
      onSelectedChange(icon.id);
      iconRefs.current.get(icon.id)?.focus();
      setMenu({ x, y, iconId: icon.id });
    },
    [onSelectedChange],
  );

  const handleIconKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, icon: DesktopIconItem, index: number) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        !event.altKey &&
        (event.key === "ArrowLeft" ||
          event.key === "ArrowRight" ||
          event.key === "ArrowUp" ||
          event.key === "ArrowDown")
      ) {
        event.preventDefault();
        const originCell = layout.cells[icon.id];
        if (!originCell) return;
        const dimensions = getGridDimensions(viewport.width, viewport.height);
        const columnDelta = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
        const rowDelta = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
        const nextCell: GridCell = {
          column: Math.min(dimensions.columns - 1, Math.max(0, originCell.column + columnDelta)),
          row: Math.min(dimensions.rows - 1, Math.max(0, originCell.row + rowDelta)),
        };
        if (nextCell.column !== originCell.column || nextCell.row !== originCell.row) {
          tryPlaceIcon(icon, nextCell);
        }
        return;
      }

      const moveFocus = (targetIndex: number) => {
        const clamped = Math.min(visibleIcons.length - 1, Math.max(0, targetIndex));
        const target = visibleIcons[clamped];
        if (target) {
          onSelectedChange(target.id);
          iconRefs.current.get(target.id)?.focus();
        }
      };
      switch (event.key) {
        case "Enter":
          event.preventDefault();
          openIcon(icon);
          break;
        case "F2":
          if (icon.renamable) {
            event.preventDefault();
            startRename(icon);
          }
          break;
        case "ContextMenu":
          event.preventDefault();
          break;
        case "F10":
          if (event.shiftKey) {
            event.preventDefault();
            const rect = event.currentTarget.getBoundingClientRect();
            openIconMenuAt(icon, rect.right - 4, rect.bottom - 4);
          }
          break;
        case "ArrowRight":
        case "ArrowDown":
          event.preventDefault();
          moveFocus(index + 1);
          break;
        case "ArrowLeft":
        case "ArrowUp":
          event.preventDefault();
          moveFocus(index - 1);
          break;
        case "Home":
          event.preventDefault();
          moveFocus(0);
          break;
        case "End":
          event.preventDefault();
          moveFocus(visibleIcons.length - 1);
          break;
        case " ":
          event.preventDefault();
          onSelectedChange(icon.id);
          break;
        default:
          break;
      }
    },
    [
      layout.cells,
      onSelectedChange,
      openIcon,
      openIconMenuAt,
      startRename,
      tryPlaceIcon,
      viewport.height,
      viewport.width,
      visibleIcons,
    ],
  );

  const confirmDeleteNote = useCallback(() => {
    if (!notePendingDelete) return;
    const result = useNotepadStore.getState().deleteNote(notePendingDelete.id);
    if (!result.ok) {
      notify({ title: "Could not delete note", message: result.error, tone: "error" });
      setNotePendingDelete(null);
      return;
    }
    const iconId = getNotepadIconId(notePendingDelete.id);
    useDesktopStore.getState().resetIconPosition(iconId);
    if (selectedId === iconId) onSelectedChange(null);
    setNotePendingDelete(null);
  }, [notePendingDelete, onSelectedChange, selectedId]);

  const contextIcon = menu ? visibleIcons.find((icon) => icon.id === menu.iconId) : undefined;
  const contextNoteId = contextIcon?.noteId ?? null;
  const contextItems: ContextMenuItem[] = contextIcon
    ? [
        {
          id: "open",
          label: "Open",
          icon: FolderOpen,
          onSelect: () => openIcon(contextIcon),
        },
        {
          id: "rename",
          label: "Rename",
          icon: Pencil,
          disabled: !contextIcon.renamable,
          onSelect: () => startRename(contextIcon),
        },
        ...(contextNoteId
          ? [
              {
                id: "delete-note",
                label: "Delete note",
                icon: Trash2,
                separatorBefore: true,
                onSelect: () =>
                  setNotePendingDelete({
                    id: contextNoteId,
                    name: getIconLabel(contextIcon),
                  }),
              },
            ]
          : []),
        ...(positions[contextIcon.id]
          ? [
              {
                id: "reset-position",
                label: "Reset icon position",
                icon: Undo2,
                separatorBefore: true,
                onSelect: () => {
                  useDesktopStore.getState().resetIconPosition(contextIcon.id);
                },
              },
            ]
          : []),
      ]
    : [];

  return (
    <div
      ref={layerRef}
      className="desktop-icons-layer"
      data-refreshing={refreshing}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onSelectedChange(null);
      }}
    >
      {visibleIcons.map((icon, index) => {
        const label = getIconLabel(icon);
        const position = getIconPosition(icon, index);
        const isRenaming = renamingId === icon.id;
        return (
          <div
            key={icon.id}
            className="absolute"
            style={{ left: position.x, top: position.y, width: 90 }}
          >
            {isRenaming ? (
              <div className="flex w-[90px] flex-col items-center gap-1 p-1">
                <PixelIcon name={icon.icon} size={48} />
                <input
                  className="desktop-icon__rename-input"
                  aria-label={`Rename ${label}`}
                  value={renameDraft}
                  maxLength={36}
                  autoFocus
                  onFocus={(event) => event.currentTarget.select()}
                  onChange={(event) => setRenameDraft(event.target.value)}
                  onPointerDown={(event) => event.stopPropagation()}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      commitRename(icon);
                    } else if (event.key === "Escape") {
                      event.preventDefault();
                      event.stopPropagation();
                      cancelRename(icon.id);
                    }
                  }}
                  onBlur={() => commitRename(icon)}
                />
              </div>
            ) : (
              <button
                type="button"
                ref={(element) => {
                  if (element) iconRefs.current.set(icon.id, element);
                  else iconRefs.current.delete(icon.id);
                }}
                className={cx("desktop-icon")}
                aria-label={label}
                aria-pressed={selectedId === icon.id}
                data-selected={selectedId === icon.id}
                data-icon-id={icon.id}
                data-recycle-target={
                  icon.id === "recycle-bin" && isDraggingOverRecycleBin ? "true" : undefined
                }
                onPointerDown={(event) => handlePointerDown(event, icon, index)}
                onPointerMove={handlePointerMove}
                onPointerUp={(event) => endPointerSession(event, icon, false)}
                onPointerCancel={(event) => endPointerSession(event, icon, true)}
                onClick={() => handleIconClick(icon)}
                onDoubleClick={() => handleIconDoubleClick(icon)}
                onKeyDown={(event) => handleIconKeyDown(event, icon, index)}
                onContextMenu={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  openIconMenuAt(icon, event.clientX, event.clientY);
                }}
              >
                <PixelIcon name={icon.icon} size={48} className="desktop-icon__image" />
                <span className="desktop-icon__label">{label}</span>
              </button>
            )}
          </div>
        );
      })}

      {menu && contextIcon ? (
        <ContextMenu
          x={menu.x}
          y={menu.y}
          items={contextItems}
          ariaLabel={`${getIconLabel(contextIcon)} icon menu`}
          onClose={() => setMenu(null)}
        />
      ) : null}

      <RetroDialog
        open={notePendingDelete !== null}
        title="Delete note"
        onClose={() => setNotePendingDelete(null)}
        width={380}
        footer={
          <>
            <RetroButton onClick={() => setNotePendingDelete(null)} data-autofocus>
              Cancel
            </RetroButton>
            <RetroButton tone="danger" onClick={confirmDeleteNote}>
              Delete note
            </RetroButton>
          </>
        }
      >
        <p className="text-sm leading-relaxed">
          Delete “{notePendingDelete?.name}” from the desktop? This cannot be undone.
        </p>
      </RetroDialog>
    </div>
  );
}
