/**
 * Pixel Paint engine: a tiny, deterministic, DOM-free raster editor.
 *
 * Documents are immutable: every operation returns a new document, so undo and
 * redo are simply references to previous documents. The grid is intentionally
 * small (64 × 48) so pixel art stays crisp and every operation is cheap.
 */

export const PAINT_WIDTH = 64;
export const PAINT_HEIGHT = 48;
export const PAINT_MAX_HISTORY = 40;

export interface PaintColor {
  index: number;
  name: string;
  hex: string;
}

/** 16-colour palette. Index 0 is white and doubles as the eraser colour. */
export const PAINT_PALETTE: readonly PaintColor[] = [
  { index: 0, name: "White", hex: "#ffffff" },
  { index: 1, name: "Black", hex: "#000000" },
  { index: 2, name: "Dark grey", hex: "#555555" },
  { index: 3, name: "Light grey", hex: "#c0c0c0" },
  { index: 4, name: "Maroon", hex: "#7f0000" },
  { index: 5, name: "Red", hex: "#e01b1b" },
  { index: 6, name: "Orange", hex: "#ff7f00" },
  { index: 7, name: "Gold", hex: "#ffd700" },
  { index: 8, name: "Yellow", hex: "#ffff00" },
  { index: 9, name: "Dark green", hex: "#0a6b2a" },
  { index: 10, name: "Green", hex: "#00c853" },
  { index: 11, name: "Teal", hex: "#008080" },
  { index: 12, name: "Cyan", hex: "#00e5ff" },
  { index: 13, name: "Navy", hex: "#000080" },
  { index: 14, name: "Blue", hex: "#1e5bff" },
  { index: 15, name: "Magenta", hex: "#d500f9" },
];

export const ERASER_COLOR_INDEX = 0;
export const DEFAULT_COLOR_INDEX = 1;

export type PaintTool = "pencil" | "eraser" | "fill" | "line" | "rect";

export const PAINT_TOOLS: readonly PaintTool[] = ["pencil", "eraser", "fill", "line", "rect"];

export function isPaintTool(value: string): value is PaintTool {
  return (PAINT_TOOLS as readonly string[]).includes(value);
}

export interface Point {
  x: number;
  y: number;
}

export interface PaintDocument {
  readonly width: number;
  readonly height: number;
  /** One palette index per pixel, row-major. */
  readonly pixels: Uint8Array;
}

export interface PaintState {
  readonly past: readonly PaintDocument[];
  readonly present: PaintDocument;
  readonly future: readonly PaintDocument[];
}

function createBlankPixels(width: number, height: number): Uint8Array {
  // Uint8Array is zero-filled, and 0 is white (also the eraser colour).
  return new Uint8Array(width * height);
}

export function createDocument(width: number = PAINT_WIDTH, height: number = PAINT_HEIGHT): PaintDocument {
  return { width, height, pixels: createBlankPixels(width, height) };
}

export function isInBounds(doc: PaintDocument, x: number, y: number): boolean {
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && x < doc.width && y >= 0 && y < doc.height;
}

export function getPixel(doc: PaintDocument, x: number, y: number): number | null {
  if (!isInBounds(doc, x, y)) return null;
  const value = doc.pixels[y * doc.width + x];
  return value === undefined ? null : value;
}

function clampColor(colorIndex: number): number {
  if (!Number.isInteger(colorIndex)) return ERASER_COLOR_INDEX;
  return Math.min(PAINT_PALETTE.length - 1, Math.max(0, colorIndex));
}

function cloneDocument(doc: PaintDocument): PaintDocument {
  return { width: doc.width, height: doc.height, pixels: new Uint8Array(doc.pixels) };
}

/** Immutably paints a single pixel. Out-of-bounds coordinates are ignored. */
export function setPixel(doc: PaintDocument, x: number, y: number, colorIndex: number): PaintDocument {
  if (!isInBounds(doc, x, y)) return doc;
  const color = clampColor(colorIndex);
  const offset = y * doc.width + x;
  if (doc.pixels[offset] === color) return doc;
  const next = cloneDocument(doc);
  next.pixels[offset] = color;
  return next;
}

/**
 * Bresenham line between two pixels (inclusive). Used both for freehand strokes
 * (no gaps when the pointer moves fast) and for the Line tool.
 */
export function paintLine(
  doc: PaintDocument,
  from: Point,
  to: Point,
  colorIndex: number,
): PaintDocument {
  const color = clampColor(colorIndex);
  const next = cloneDocument(doc);
  let changed = false;
  let x = Math.round(from.x);
  let y = Math.round(from.y);
  const targetX = Math.round(to.x);
  const targetY = Math.round(to.y);
  const deltaX = Math.abs(targetX - x);
  const deltaY = Math.abs(targetY - y);
  const stepX = x < targetX ? 1 : -1;
  const stepY = y < targetY ? 1 : -1;
  let error = deltaX - deltaY;

  // The loop runs at most width + height iterations for valid coordinates.
  for (let guard = 0; guard <= doc.width + doc.height; guard += 1) {
    if (x >= 0 && x < doc.width && y >= 0 && y < doc.height) {
      const offset = y * doc.width + x;
      if (next.pixels[offset] !== color) {
        next.pixels[offset] = color;
        changed = true;
      }
    }
    if (x === targetX && y === targetY) break;
    const doubledError = 2 * error;
    if (doubledError > -deltaY) {
      error -= deltaY;
      x += stepX;
    }
    if (doubledError < deltaX) {
      error += deltaX;
      y += stepY;
    }
  }

  return changed ? next : doc;
}

function fillSpan(doc: PaintDocument, x0: number, y0: number, x1: number, y1: number, color: number): void {
  const startX = Math.max(0, Math.min(x0, x1));
  const endX = Math.min(doc.width - 1, Math.max(x0, x1));
  const startY = Math.max(0, Math.min(y0, y1));
  const endY = Math.min(doc.height - 1, Math.max(y0, y1));
  for (let y = startY; y <= endY; y += 1) {
    for (let x = startX; x <= endX; x += 1) {
      doc.pixels[y * doc.width + x] = color;
    }
  }
}

/** Immutably draws an outlined rectangle between two corner pixels (inclusive). */
export function paintRect(
  doc: PaintDocument,
  from: Point,
  to: Point,
  colorIndex: number,
): PaintDocument {
  const color = clampColor(colorIndex);
  const next = cloneDocument(doc);
  const x0 = Math.round(from.x);
  const y0 = Math.round(from.y);
  const x1 = Math.round(to.x);
  const y1 = Math.round(to.y);
  fillSpan(next, x0, y0, x1, y0, color);
  fillSpan(next, x0, y1, x1, y1, color);
  fillSpan(next, x0, y0, x0, y1, color);
  fillSpan(next, x1, y0, x1, y1, color);
  return next;
}

/**
 * Four-connected flood fill. Returns the original document when the target
 * already has the requested colour or the seed is out of bounds.
 */
export function floodFill(
  doc: PaintDocument,
  x: number,
  y: number,
  colorIndex: number,
): PaintDocument {
  if (!isInBounds(doc, x, y)) return doc;
  const color = clampColor(colorIndex);
  const target = doc.pixels[y * doc.width + x];
  if (target === undefined || target === color) return doc;

  const next = cloneDocument(doc);
  const stack: Array<[number, number]> = [[x, y]];
  while (stack.length > 0) {
    const point = stack.pop();
    if (!point) break;
    const [currentX, currentY] = point;
    if (currentX < 0 || currentX >= next.width || currentY < 0 || currentY >= next.height) continue;
    const offset = currentY * next.width + currentX;
    if (next.pixels[offset] !== target) continue;
    next.pixels[offset] = color;
    stack.push([currentX + 1, currentY], [currentX - 1, currentY], [currentX, currentY + 1], [currentX, currentY - 1]);
  }
  return next;
}

/** Applies a single-point tool (pencil, eraser or fill) at a pixel. */
export function applyPointTool(
  doc: PaintDocument,
  tool: Extract<PaintTool, "pencil" | "eraser" | "fill">,
  point: Point,
  colorIndex: number,
): PaintDocument {
  if (tool === "fill") return floodFill(doc, point.x, point.y, colorIndex);
  const color = tool === "eraser" ? ERASER_COLOR_INDEX : colorIndex;
  return setPixel(doc, point.x, point.y, color);
}

/**
 * Applies a tool along a stroke. Pencil and eraser interpolate between the
 * previous and current point; line/rect use `start` as the anchor; fill only
 * acts at the current point.
 */
export function applyStrokeTool(
  doc: PaintDocument,
  tool: PaintTool,
  start: Point,
  current: Point,
  colorIndex: number,
): PaintDocument {
  switch (tool) {
    case "pencil":
      return paintLine(doc, start, current, colorIndex);
    case "eraser":
      return paintLine(doc, start, current, ERASER_COLOR_INDEX);
    case "fill":
      return floodFill(doc, current.x, current.y, colorIndex);
    case "line":
      return paintLine(doc, start, current, colorIndex);
    case "rect":
      return paintRect(doc, start, current, colorIndex);
  }
}

export function documentsEqual(a: PaintDocument, b: PaintDocument): boolean {
  if (a.width !== b.width || a.height !== b.height) return false;
  if (a.pixels === b.pixels) return true;
  if (a.pixels.length !== b.pixels.length) return false;
  for (let index = 0; index < a.pixels.length; index += 1) {
    if (a.pixels[index] !== b.pixels[index]) return false;
  }
  return true;
}

export function isBlankDocument(doc: PaintDocument): boolean {
  for (let index = 0; index < doc.pixels.length; index += 1) {
    if (doc.pixels[index] !== ERASER_COLOR_INDEX) return false;
  }
  return true;
}

export function countPaintedPixels(doc: PaintDocument): number {
  let count = 0;
  for (let index = 0; index < doc.pixels.length; index += 1) {
    if (doc.pixels[index] !== ERASER_COLOR_INDEX) count += 1;
  }
  return count;
}

/* -------------------------------------------------------------------------- */
/*  History                                                                    */
/* -------------------------------------------------------------------------- */

export function createPaintState(doc: PaintDocument = createDocument()): PaintState {
  return { past: [], present: doc, future: [] };
}

/**
 * Commits a new document to history. No-op documents are ignored, the previous
 * present moves into `past`, redo history is cleared and history is capped.
 */
export function commitDocument(state: PaintState, next: PaintDocument): PaintState {
  if (documentsEqual(state.present, next)) return state;
  const past = [...state.past, state.present].slice(-PAINT_MAX_HISTORY);
  return { past, present: next, future: [] };
}

export function canUndo(state: PaintState): boolean {
  return state.past.length > 0;
}

export function canRedo(state: PaintState): boolean {
  return state.future.length > 0;
}

export function undo(state: PaintState): PaintState {
  const previous = state.past[state.past.length - 1];
  if (!previous) return state;
  return {
    past: state.past.slice(0, -1),
    present: previous,
    future: [state.present, ...state.future],
  };
}

export function redo(state: PaintState): PaintState {
  const next = state.future[0];
  if (!next) return state;
  return {
    past: [...state.past, state.present],
    present: next,
    future: state.future.slice(1),
  };
}

/* -------------------------------------------------------------------------- */
/*  Rendering helpers (DOM-free so they can be unit tested)                    */
/* -------------------------------------------------------------------------- */

const colorRgbCache = new Map<number, readonly [number, number, number]>();

function paletteRgb(index: number): readonly [number, number, number] {
  const cached = colorRgbCache.get(index);
  if (cached) return cached;
  const entry = PAINT_PALETTE[clampColor(index)] ?? PAINT_PALETTE[0];
  const hex = entry?.hex ?? "#ffffff";
  const rgb: readonly [number, number, number] = [
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16),
  ];
  colorRgbCache.set(index, rgb);
  return rgb;
}

/** Converts a document into opaque RGBA bytes suitable for `ImageData`. */
export function toRgba(doc: PaintDocument): Uint8ClampedArray<ArrayBuffer> {
  const data = new Uint8ClampedArray(new ArrayBuffer(doc.width * doc.height * 4));
  for (let index = 0; index < doc.pixels.length; index += 1) {
    const [red, green, blue] = paletteRgb(doc.pixels[index] ?? 0);
    const offset = index * 4;
    data[offset] = red;
    data[offset + 1] = green;
    data[offset + 2] = blue;
    data[offset + 3] = 255;
  }
  return data;
}

/** Euclidean-ish RGB distance used by tests to assert colour placement. */
export function rgbDistance(a: readonly [number, number, number], b: readonly [number, number, number]): number {
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
}
