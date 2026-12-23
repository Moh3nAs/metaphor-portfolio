"use client";

import {
  Download,
  Eraser,
  PaintBucket,
  Pencil,
  Redo2,
  RotateCcw,
  Slash,
  Square,
  Trash2,
  Undo2,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { RetroDialog } from "@/components/dialogs/RetroDialog";
import { RetroButton } from "@/components/ui/RetroControls";
import {
  applyPointTool,
  applyStrokeTool,
  canRedo,
  canUndo,
  commitDocument,
  createDocument,
  createPaintState,
  DEFAULT_COLOR_INDEX,
  isBlankDocument,
  PAINT_HEIGHT,
  PAINT_PALETTE,
  PAINT_WIDTH,
  redo,
  toRgba,
  undo,
  type PaintDocument,
  type PaintState,
  type PaintTool,
  type Point,
} from "@/features/paint/engine";
import { useAppReset } from "@/os/runtime/useAppReset";
import { playSystemSound } from "@/os/sound/soundManager";

const EXPORT_SCALE = 10;

interface ToolDefinition {
  id: PaintTool;
  label: string;
  shortcutHint: string;
  icon: typeof Pencil;
}

const TOOLS: ToolDefinition[] = [
  { id: "pencil", label: "Pencil", shortcutHint: "Draw freehand pixels", icon: Pencil },
  { id: "eraser", label: "Eraser", shortcutHint: "Erase back to white", icon: Eraser },
  { id: "fill", label: "Fill", shortcutHint: "Flood-fill an area", icon: PaintBucket },
  { id: "line", label: "Line", shortcutHint: "Drag from A to B", icon: Slash },
  { id: "rect", label: "Rectangle", shortcutHint: "Drag to draw an outline", icon: Square },
];

const TOOL_BY_ID: Record<PaintTool, ToolDefinition> = {
  pencil: TOOLS[0] as ToolDefinition,
  eraser: TOOLS[1] as ToolDefinition,
  fill: TOOLS[2] as ToolDefinition,
  line: TOOLS[3] as ToolDefinition,
  rect: TOOLS[4] as ToolDefinition,
};

interface DragState {
  pointerId: number;
  tool: PaintTool;
  colorIndex: number;
  /** Document before the stroke started. */
  base: PaintDocument;
  start: Point;
  last: Point;
  /** Latest preview (stroke applied to `base`). */
  preview: PaintDocument;
  changed: boolean;
}

function clampPoint(point: Point, width: number, height: number): Point {
  return {
    x: Math.min(width - 1, Math.max(0, point.x)),
    y: Math.min(height - 1, Math.max(0, point.y)),
  };
}

function renderDocument(canvas: HTMLCanvasElement, doc: PaintDocument): void {
  if (canvas.width !== doc.width) canvas.width = doc.width;
  if (canvas.height !== doc.height) canvas.height = doc.height;
  const context = canvas.getContext("2d");
  if (!context) return;
  const image = new ImageData(toRgba(doc), doc.width, doc.height);
  context.putImageData(image, 0, 0);
}

function buildExportName(now: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `mohsen-paint-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}.png`;
}

/** Builds a scaled-up PNG from the document. Returns null when toBlob fails. */
function exportDocumentAsPng(doc: PaintDocument): Promise<Blob | null> {
  const source = document.createElement("canvas");
  source.width = doc.width;
  source.height = doc.height;
  const sourceContext = source.getContext("2d");
  if (!sourceContext) return Promise.resolve(null);
  sourceContext.putImageData(new ImageData(toRgba(doc), doc.width, doc.height), 0, 0);

  const scaled = document.createElement("canvas");
  scaled.width = doc.width * EXPORT_SCALE;
  scaled.height = doc.height * EXPORT_SCALE;
  const scaledContext = scaled.getContext("2d");
  if (!scaledContext) return Promise.resolve(null);
  scaledContext.imageSmoothingEnabled = false;
  scaledContext.drawImage(source, 0, 0, scaled.width, scaled.height);
  return new Promise((resolve) => {
    scaled.toBlob((blob) => resolve(blob), "image/png");
  });
}

/**
 * Paint: a real pixel-art editor. Draw with the mouse, touch or a keyboard
 * pixel cursor; undo and redo every change; export a crisp, scaled PNG.
 */
export default function PaintApp() {
  const [paint, setPaint] = useState<PaintState>(() => createPaintState());
  const [tool, setToolState] = useState<PaintTool>("pencil");
  const [colorIndex, setColorIndex] = useState(DEFAULT_COLOR_INDEX);
  const [cursor, setCursor] = useState<Point>({ x: Math.floor(PAINT_WIDTH / 2), y: Math.floor(PAINT_HEIGHT / 2) });
  const [shapeAnchor, setShapeAnchor] = useState<Point | null>(null);
  const [dragPreview, setDragPreview] = useState<PaintDocument | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [status, setStatus] = useState("Draw with the mouse, touch or the keyboard pixel cursor. Ctrl+Z undoes.");
  const [exporting, setExporting] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const paintRef = useRef(paint);

  useEffect(() => {
    paintRef.current = paint;
  }, [paint]);

  const present = paint.present;
  const undoAvailable = canUndo(paint);
  const redoAvailable = canRedo(paint);
  const selectedColor = PAINT_PALETTE[colorIndex] ?? PAINT_PALETTE[0];

  // Derived preview for the keyboard line/rectangle anchor.
  const anchorPreview = useMemo(() => {
    if (shapeAnchor === null) return null;
    if (tool !== "line" && tool !== "rect") return null;
    return applyStrokeTool(present, tool, shapeAnchor, cursor, colorIndex);
  }, [colorIndex, cursor, present, shapeAnchor, tool]);

  const visibleDocument = dragPreview ?? anchorPreview ?? present;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) renderDocument(canvas, visibleDocument);
  }, [visibleDocument]);

  const setTool = useCallback((next: PaintTool) => {
    setToolState(next);
    setShapeAnchor(null);
    setDragPreview(null);
    dragRef.current = null;
    setStatus(
      next === "fill"
        ? "Fill tool: click an area to flood-fill it with the selected colour."
        : next === "line" || next === "rect"
          ? `${TOOL_BY_ID[next].label} tool: drag on the canvas, or press Enter on the canvas to set an anchor and Enter again to finish.`
          : `${TOOL_BY_ID[next].label} selected.`,
    );
  }, []);

  const pointFromEvent = useCallback((event: PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current;
    const current = paintRef.current.present;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
    const x = Math.floor(((event.clientX - rect.left) / rect.width) * current.width);
    const y = Math.floor(((event.clientY - rect.top) / rect.height) * current.height);
    return clampPoint({ x, y }, current.width, current.height);
  }, []);

  /* ----------------------------- History ---------------------------------- */

  const commit = useCallback((next: PaintDocument, message: string, sound: "click" | "close" | "notify" = "click") => {
    setPaint((current) => commitDocument(current, next));
    setStatus(message);
    playSystemSound(sound);
  }, []);

  const handleUndo = useCallback(() => {
    setShapeAnchor(null);
    setDragPreview(null);
    dragRef.current = null;
    setPaint((current) => {
      if (!canUndo(current)) return current;
      setStatus("Undone.");
      return undo(current);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setShapeAnchor(null);
    setDragPreview(null);
    dragRef.current = null;
    setPaint((current) => {
      if (!canRedo(current)) return current;
      setStatus("Redone.");
      return redo(current);
    });
  }, []);

  const clearCanvas = useCallback(() => {
    setConfirmClear(false);
    setShapeAnchor(null);
    setDragPreview(null);
    dragRef.current = null;
    const next = createDocument(present.width, present.height);
    if (isBlankDocument(present)) {
      setStatus("The canvas is already blank.");
      return;
    }
    commit(next, "Canvas cleared. Press Ctrl+Z (or Undo) to bring your drawing back.", "close");
  }, [commit, present]);

  const requestClear = useCallback(() => {
    setShapeAnchor(null);
    setDragPreview(null);
    dragRef.current = null;
    if (isBlankDocument(paintRef.current.present)) {
      setStatus("The canvas is already blank.");
      return;
    }
    setConfirmClear(true);
  }, []);

  /* ----------------------------- Export ----------------------------------- */

  const handleExport = useCallback(async () => {
    if (exporting) return;
    setExporting(true);
    setStatus("Rendering PNG…");
    try {
      const doc = paintRef.current.present;
      const blob = await exportDocumentAsPng(doc);
      if (!blob) {
        setStatus("PNG export failed: this browser could not encode the image.");
        playSystemSound("error");
        return;
      }
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = buildExportName(new Date());
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
      setStatus(`Exported ${doc.width * EXPORT_SCALE} × ${doc.height * EXPORT_SCALE} PNG (${doc.width} × ${doc.height} art, scaled ${EXPORT_SCALE}×).`);
      playSystemSound("notify");
    } catch (error) {
      console.error("[paint] PNG export failed.", error);
      setStatus("PNG export failed. Nothing was downloaded.");
      playSystemSound("error");
    } finally {
      setExporting(false);
    }
  }, [exporting]);

  /* ----------------------------- Pointer ---------------------------------- */

  const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    event.preventDefault();
    const current = paintRef.current.present;
    setShapeAnchor(null);
    const point = pointFromEvent(event);
    setCursor(point);

    if (tool === "fill") {
      const next = applyPointTool(current, "fill", point, colorIndex);
      if (next !== current) commit(next, `Filled at column ${point.x + 1}, row ${point.y + 1}.`);
      else setStatus("That area already has this colour.");
      return;
    }

    event.currentTarget.focus({ preventScroll: true });
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is best-effort (unsupported in some older browsers).
    }
    const preview = applyPointTool(current, tool === "eraser" ? "eraser" : "pencil", point, colorIndex);
    dragRef.current = {
      pointerId: event.pointerId,
      tool,
      colorIndex,
      base: current,
      start: point,
      last: point,
      preview,
      changed: tool === "pencil" || tool === "eraser" ? preview !== current : false,
    };
    if (tool === "line" || tool === "rect") {
      setDragPreview(applyStrokeTool(current, tool, point, point, colorIndex));
      setStatus(`${TOOL_BY_ID[tool].label}: release to place it.`);
    } else {
      setDragPreview(preview);
    }
  };

  const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    const point = pointFromEvent(event);
    setCursor(point);
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (point.x === drag.last.x && point.y === drag.last.y) return;
    drag.last = point;

    let preview: PaintDocument;
    if (drag.tool === "pencil") preview = applyStrokeTool(drag.preview, "pencil", drag.start, point, drag.colorIndex);
    else if (drag.tool === "eraser") preview = applyStrokeTool(drag.preview, "eraser", drag.start, point, drag.colorIndex);
    else preview = applyStrokeTool(drag.base, drag.tool, drag.start, point, drag.colorIndex);

    drag.start = point;
    drag.preview = preview;
    drag.changed = preview !== drag.base;
    setDragPreview(preview);
  };

  const finishPointer = (event: PointerEvent<HTMLCanvasElement>, cancelled: boolean) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Releasing a capture that was never granted is harmless.
    }
    setDragPreview(null);
    if (cancelled) {
      setStatus("Stroke cancelled.");
      return;
    }
    if (drag.preview === drag.base) {
      setStatus("Nothing changed.");
      return;
    }
    const label = TOOL_BY_ID[drag.tool].label;
    commit(
      drag.preview,
      drag.tool === "line" || drag.tool === "rect"
        ? `${label} drawn from (${drag.start.x + 1}, ${drag.start.y + 1}) to (${drag.last.x + 1}, ${drag.last.y + 1}).`
        : `${label}: pixel (${drag.last.x + 1}, ${drag.last.y + 1}).`,
    );
  };

  /* ----------------------------- Keyboard --------------------------------- */

  const applyAtCursor = useCallback(() => {
    const current = paintRef.current.present;
    const point = clampPoint(cursor, current.width, current.height);

    if (tool === "pencil" || tool === "eraser" || tool === "fill") {
      const next = applyPointTool(current, tool, point, colorIndex);
      if (next === current) {
        setStatus(
          tool === "fill"
            ? "That area already has this colour."
            : "Nothing changed at that pixel.",
        );
        return;
      }
      commit(
        next,
        tool === "fill"
          ? `Filled at column ${point.x + 1}, row ${point.y + 1}.`
          : `${tool === "eraser" ? "Erased" : "Painted"} pixel (${point.x + 1}, ${point.y + 1}).`,
      );
      return;
    }

    // Line and rectangle use a two-step anchor for keyboard users.
    if (shapeAnchor === null) {
      setShapeAnchor(point);
      setStatus(
        `${TOOL_BY_ID[tool].label} anchor set at (${point.x + 1}, ${point.y + 1}). Move with the arrow keys, press Enter to finish or Escape to cancel.`,
      );
      playSystemSound("click");
      return;
    }
    const next = applyStrokeTool(current, tool, shapeAnchor, point, colorIndex);
    setShapeAnchor(null);
    if (next === current) {
      setStatus("Nothing changed.");
      return;
    }
    commit(
      next,
      `${TOOL_BY_ID[tool].label} drawn from (${shapeAnchor.x + 1}, ${shapeAnchor.y + 1}) to (${point.x + 1}, ${point.y + 1}).`,
    );
  }, [colorIndex, commit, cursor, shapeAnchor, tool]);

  const handleCanvasKeyDown = (event: KeyboardEvent<HTMLCanvasElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const current = paintRef.current.present;
    const step = event.shiftKey ? 4 : 1;

    switch (event.key) {
      case "ArrowLeft":
        event.preventDefault();
        setCursor(clampPoint({ x: cursor.x - step, y: cursor.y }, current.width, current.height));
        return;
      case "ArrowRight":
        event.preventDefault();
        setCursor(clampPoint({ x: cursor.x + step, y: cursor.y }, current.width, current.height));
        return;
      case "ArrowUp":
        event.preventDefault();
        setCursor(clampPoint({ x: cursor.x, y: cursor.y - step }, current.width, current.height));
        return;
      case "ArrowDown":
        event.preventDefault();
        setCursor(clampPoint({ x: cursor.x, y: cursor.y + step }, current.width, current.height));
        return;
      case " ":
      case "Spacebar":
      case "Enter":
        event.preventDefault();
        applyAtCursor();
        return;
      case "Escape":
        if (shapeAnchor !== null) {
          event.preventDefault();
          setShapeAnchor(null);
          setStatus("Shape cancelled.");
        }
        return;
      default:
        return;
    }
  };

  const handleAppKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key === "z" && !event.shiftKey) {
      event.preventDefault();
      handleUndo();
    } else if ((key === "y" && !event.shiftKey) || (key === "z" && event.shiftKey)) {
      event.preventDefault();
      handleRedo();
    } else if (key === "s" && !event.shiftKey) {
      event.preventDefault();
      void handleExport();
    }
  };

  useAppReset(
    "paint",
    useCallback(() => {
      setShapeAnchor(null);
      setDragPreview(null);
      dragRef.current = null;
      if (isBlankDocument(paintRef.current.present)) {
        setPaint(createPaintState());
        setStatus("Paint reset to a blank canvas.");
        return;
      }
      setConfirmClear(true);
    }, []),
  );

  const cursorLabel = `Paint canvas, ${present.width} by ${present.height} pixels. Pixel cursor at column ${cursor.x + 1}, row ${cursor.y + 1}. Tool: ${TOOL_BY_ID[tool].label}. Colour: ${selectedColor?.name ?? "Black"}. Arrow keys move the cursor, Enter or Space applies the tool.`;

  return (
    <div className="app-page flex h-full min-h-0 flex-col" onKeyDown={handleAppKeyDown}>
      <div
        className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-win-shadow p-1.5 shadow-[0_1px_0_var(--win-highlight)]"
        role="toolbar"
        aria-label="Paint tools"
      >
        <div role="group" aria-label="Drawing tools" className="flex flex-wrap gap-1">
          {TOOLS.map((entry) => {
            const Icon = entry.icon;
            const selected = tool === entry.id;
            return (
              <RetroButton
                key={entry.id}
                compact
                aria-pressed={selected}
                data-active={selected}
                title={entry.shortcutHint}
                onClick={() => setTool(entry.id)}
              >
                <Icon size={13} aria-hidden="true" />
                <span className="hidden sm:inline">{entry.label}</span>
                <span className="sm:hidden">{entry.label.slice(0, 3)}</span>
              </RetroButton>
            );
          })}
        </div>

        <span aria-hidden="true" className="mx-0.5 hidden h-6 w-px bg-win-shadow sm:block" />

        <div className="flex items-center gap-1">
          <RetroButton compact onClick={handleUndo} disabled={!undoAvailable} title="Undo (Ctrl+Z)">
            <Undo2 size={13} aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Undo</span>
          </RetroButton>
          <RetroButton compact onClick={handleRedo} disabled={!redoAvailable} title="Redo (Ctrl+Y)">
            <Redo2 size={13} aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Redo</span>
          </RetroButton>
        </div>

        <div className="ms-auto flex flex-wrap items-center gap-1.5">
          <RetroButton compact onClick={requestClear} title="Clear the canvas">
            <Trash2 size={13} aria-hidden="true" />
            Clear
          </RetroButton>
          <RetroButton compact onClick={() => void handleExport()} disabled={exporting} title="Export PNG (Ctrl+S)">
            <Download size={13} aria-hidden="true" />
            {exporting ? "Exporting…" : "Export PNG"}
          </RetroButton>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-auto lg:flex-row">
        <div className="flex flex-1 items-start justify-center overflow-auto bg-win-panel-light p-3 sm:p-4">
          <div className="relative w-full max-w-[512px] shrink-0" style={{ boxShadow: "var(--bevel-window)" }}>
            <div className="bevel-sunken relative bg-white p-[6px]">
              <div className="relative">
                <canvas
                  ref={canvasRef}
                  width={present.width}
                  height={present.height}
                  tabIndex={0}
                  role="application"
                  aria-roledescription="pixel canvas"
                  aria-label={cursorLabel}
                  className="pixelated block aspect-[4/3] w-full touch-none select-none bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                  style={{ imageRendering: "pixelated", cursor: "crosshair" }}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={(event) => finishPointer(event, false)}
                  onPointerCancel={(event) => finishPointer(event, true)}
                  onKeyDown={handleCanvasKeyDown}
                />
                {/* Pixel cursor indicator; purely visual, described by the canvas label. */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute"
                  style={{
                    left: `${(cursor.x / present.width) * 100}%`,
                    top: `${(cursor.y / present.height) * 100}%`,
                    width: `${100 / present.width}%`,
                    height: `${100 / present.height}%`,
                    outline: "1px solid #ffffff",
                    boxShadow: "0 0 0 1px #000000",
                    mixBlendMode: "difference",
                    backgroundColor: "rgba(255, 255, 255, 0.25)",
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        <aside
          aria-label="Colours"
          className="shrink-0 border-t border-win-shadow p-2.5 shadow-[0_-1px_0_var(--win-highlight)] lg:w-44 lg:border-s-0 lg:border-t-0 lg:shadow-[-1px_0_0_var(--win-highlight)]"
        >
          <p className="text-xs font-bold">Colour</p>
          <div className="mt-1.5 flex items-center gap-2">
            <span
              className="inline-block h-7 w-9 shrink-0"
              style={{
                backgroundColor: selectedColor?.hex ?? "#000000",
                boxShadow: "var(--bevel-field)",
              }}
              aria-hidden="true"
            />
            <span className="text-xs">
              {tool === "eraser" ? "White (eraser)" : (selectedColor?.name ?? "Black")}
            </span>
          </div>
          <div
            role="group"
            aria-label="Palette"
            className="mt-2.5 grid grid-cols-8 gap-1 lg:grid-cols-4"
          >
            {PAINT_PALETTE.map((color) => {
              const selected = colorIndex === color.index;
              return (
                <button
                  key={color.index}
                  type="button"
                  className="paint-swatch"
                  style={{ backgroundColor: color.hex }}
                  aria-label={color.name}
                  aria-pressed={selected}
                  data-active={selected}
                  title={color.name}
                  onClick={() => {
                    setColorIndex(color.index);
                    if (tool === "eraser") setToolState("pencil");
                    setStatus(`${color.name} selected.`);
                  }}
                />
              );
            })}
          </div>
          <p className="mt-2.5 text-[11px] leading-relaxed text-win-muted">
            {present.width} × {present.height} pixels. Exports as {present.width * EXPORT_SCALE} ×{" "}
            {present.height * EXPORT_SCALE} PNG.
          </p>
          <ul className="mt-2 space-y-1 text-[11px] leading-snug text-win-muted">
            <li>
              <kbd className="retro-kbd">Ctrl</kbd>+<kbd className="retro-kbd">Z</kbd> undo ·{" "}
              <kbd className="retro-kbd">Ctrl</kbd>+<kbd className="retro-kbd">Y</kbd> redo
            </li>
            <li>
              <kbd className="retro-kbd">Ctrl</kbd>+<kbd className="retro-kbd">S</kbd> export PNG
            </li>
            <li>
              On the canvas: arrows move, <kbd className="retro-kbd">Shift</kbd>+arrows jump 4 px,{" "}
              <kbd className="retro-kbd">Enter</kbd> applies
            </li>
          </ul>
        </aside>
      </div>

      <div className="file-explorer__status shrink-0">
        <span role="status" aria-live="polite" className="min-w-0 truncate">
          {status}
        </span>
        <span className="hidden shrink-0 text-win-muted sm:inline">
          Cursor: col {cursor.x + 1}, row {cursor.y + 1}
        </span>
      </div>

      <RetroDialog
        open={confirmClear}
        title="Clear the canvas?"
        onClose={() => setConfirmClear(false)}
        width={400}
        icon={<RotateCcw size={14} aria-hidden="true" />}
        footer={
          <>
            <RetroButton onClick={() => setConfirmClear(false)} data-autofocus>
              Cancel
            </RetroButton>
            <RetroButton tone="danger" onClick={clearCanvas}>
              Clear canvas
            </RetroButton>
          </>
        }
      >
        <p className="text-sm leading-relaxed">
          This replaces your drawing with a blank {present.width} × {present.height} canvas. You can
          still bring it back with Undo or Ctrl+Z until you draw again. Export a PNG first if you
          want a permanent copy.
        </p>
      </RetroDialog>
    </div>
  );
}
