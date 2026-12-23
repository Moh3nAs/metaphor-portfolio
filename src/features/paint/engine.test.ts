import { describe, expect, it } from "vitest";
import {
  DEFAULT_COLOR_INDEX,
  ERASER_COLOR_INDEX,
  PAINT_HEIGHT,
  PAINT_MAX_HISTORY,
  PAINT_PALETTE,
  PAINT_WIDTH,
  applyPointTool,
  applyStrokeTool,
  canRedo,
  canUndo,
  commitDocument,
  countPaintedPixels,
  createDocument,
  createPaintState,
  documentsEqual,
  floodFill,
  getPixel,
  isBlankDocument,
  isInBounds,
  isPaintTool,
  paintLine,
  paintRect,
  redo,
  setPixel,
  toRgba,
  undo,
} from "@/features/paint/engine";

function repeatedCommit(count: number): ReturnType<typeof createPaintState> {
  let state = createPaintState(createDocument(8, 8));
  for (let step = 0; step < count; step += 1) {
    const next = setPixel(state.present, step % 8, Math.floor(step / 8), 1 + (step % 10));
    state = commitDocument(state, next);
  }
  return state;
}

describe("Pixel Paint engine", () => {
  it("creates a blank 64x48 white document", () => {
    const doc = createDocument();
    expect(doc.width).toBe(PAINT_WIDTH);
    expect(doc.height).toBe(PAINT_HEIGHT);
    expect(doc.pixels).toHaveLength(PAINT_WIDTH * PAINT_HEIGHT);
    expect(isBlankDocument(doc)).toBe(true);
    expect(countPaintedPixels(doc)).toBe(0);
    expect(isInBounds(doc, 0, 0)).toBe(true);
    expect(isInBounds(doc, PAINT_WIDTH, 0)).toBe(false);
    expect(isInBounds(doc, 1.5, 0)).toBe(false);
    expect(getPixel(doc, -1, 0)).toBeNull();
  });

  it("recognises only the supported tools", () => {
    expect(isPaintTool("pencil")).toBe(true);
    expect(isPaintTool("eraser")).toBe(true);
    expect(isPaintTool("fill")).toBe(true);
    expect(isPaintTool("line")).toBe(true);
    expect(isPaintTool("rect")).toBe(true);
    expect(isPaintTool("spray")).toBe(false);
  });

  it("paints a pixel immutably and ignores no-op writes", () => {
    const doc = createDocument(4, 4);
    const painted = setPixel(doc, 2, 1, 5);
    expect(painted).not.toBe(doc);
    expect(getPixel(doc, 2, 1)).toBe(0);
    expect(getPixel(painted, 2, 1)).toBe(5);
    expect(setPixel(painted, 2, 1, 5)).toBe(painted);
    expect(setPixel(doc, 9, 9, 5)).toBe(doc);
  });

  it("clamps out-of-range colour indexes into the palette", () => {
    const doc = createDocument(2, 2);
    expect(getPixel(setPixel(doc, 0, 0, 999), 0, 0)).toBe(PAINT_PALETTE.length - 1);
    expect(getPixel(setPixel(doc, 1, 0, -3), 1, 0)).toBe(ERASER_COLOR_INDEX);
    expect(DEFAULT_COLOR_INDEX).toBe(1);
  });

  it("draws continuous lines including both endpoints", () => {
    const doc = createDocument(8, 8);
    const horizontal = paintLine(doc, { x: 1, y: 1 }, { x: 5, y: 1 }, 2);
    for (let x = 1; x <= 5; x += 1) {
      expect(getPixel(horizontal, x, 1)).toBe(2);
    }
    expect(countPaintedPixels(horizontal)).toBe(5);

    const diagonal = paintLine(doc, { x: 0, y: 0 }, { x: 3, y: 3 }, 4);
    for (let i = 0; i <= 3; i += 1) {
      expect(getPixel(diagonal, i, i)).toBe(4);
    }
    expect(paintLine(doc, { x: 0, y: 0 }, { x: 0, y: 0 }, 0)).toBe(doc);
  });

  it("draws outlined rectangles without filling the interior", () => {
    const doc = createDocument(6, 6);
    const rect = paintRect(doc, { x: 1, y: 1 }, { x: 4, y: 4 }, 3);
    expect(getPixel(rect, 1, 1)).toBe(3);
    expect(getPixel(rect, 4, 1)).toBe(3);
    expect(getPixel(rect, 1, 4)).toBe(3);
    expect(getPixel(rect, 4, 4)).toBe(3);
    expect(getPixel(rect, 2, 2)).toBe(0);
    expect(countPaintedPixels(rect)).toBe(12);
  });

  it("flood fills only the connected region", () => {
    const doc = createDocument(5, 5);
    const border = paintRect(doc, { x: 0, y: 0 }, { x: 4, y: 4 }, 1);
    const filled = floodFill(border, 2, 2, 6);
    expect(getPixel(filled, 2, 2)).toBe(6);
    expect(getPixel(filled, 1, 1)).toBe(6);
    expect(getPixel(filled, 0, 0)).toBe(1);
    expect(countPaintedPixels(filled)).toBe(25);
    expect(floodFill(filled, 2, 2, 6)).toBe(filled);
    expect(floodFill(border, 9, 9, 6)).toBe(border);
  });

  it("applies point and stroke tools", () => {
    const doc = createDocument(6, 6);
    expect(getPixel(applyPointTool(doc, "pencil", { x: 1, y: 1 }, 9), 1, 1)).toBe(9);
    const painted = applyPointTool(doc, "pencil", { x: 1, y: 1 }, 9);
    expect(getPixel(applyPointTool(painted, "eraser", { x: 1, y: 1 }, 9), 1, 1)).toBe(
      ERASER_COLOR_INDEX,
    );
    expect(getPixel(applyStrokeTool(doc, "line", { x: 0, y: 0 }, { x: 3, y: 0 }, 5), 2, 0)).toBe(5);
    expect(getPixel(applyStrokeTool(doc, "rect", { x: 0, y: 0 }, { x: 2, y: 2 }, 5), 0, 2)).toBe(5);
    expect(getPixel(applyStrokeTool(doc, "pencil", { x: 0, y: 0 }, { x: 0, y: 2 }, 7), 0, 1)).toBe(7);
    expect(getPixel(applyStrokeTool(doc, "fill", { x: 4, y: 4 }, { x: 4, y: 4 }, 8), 0, 0)).toBe(8);
  });

  it("manages undo and redo history immutably", () => {
    let state = createPaintState(createDocument(4, 4));
    expect(canUndo(state)).toBe(false);
    expect(canRedo(state)).toBe(false);
    expect(undo(state)).toBe(state);
    expect(redo(state)).toBe(state);

    const first = setPixel(state.present, 0, 0, 1);
    state = commitDocument(state, first);
    const second = setPixel(state.present, 1, 0, 2);
    state = commitDocument(state, second);
    expect(canUndo(state)).toBe(true);
    expect(state.past).toHaveLength(2);

    state = undo(state);
    expect(state.present).toEqual(first);
    expect(canRedo(state)).toBe(true);
    state = redo(state);
    expect(state.present).toEqual(second);

    state = undo(state);
    const third = setPixel(state.present, 2, 0, 3);
    state = commitDocument(state, third);
    expect(canRedo(state)).toBe(false);
    expect(state.present).toEqual(third);
  });

  it("ignores no-op commits and caps history length", () => {
    const initial = createPaintState(createDocument(4, 4));
    expect(commitDocument(initial, initial.present)).toBe(initial);
    const deep = repeatedCommit(PAINT_MAX_HISTORY + 15);
    expect(deep.past).toHaveLength(PAINT_MAX_HISTORY);
    expect(deep.future).toHaveLength(0);
  });

  it("compares documents by value and converts pixels to RGBA", () => {
    const a = createDocument(2, 2);
    const b = setPixel(a, 1, 1, 1);
    expect(documentsEqual(a, a)).toBe(true);
    expect(documentsEqual(a, b)).toBe(false);
    expect(documentsEqual(setPixel(a, 0, 0, 2), setPixel(a, 0, 0, 2))).toBe(true);
    expect(documentsEqual(a, createDocument(3, 2))).toBe(false);

    const rgba = toRgba(b);
    const whiteOffset = 0;
    expect(Array.from(rgba.slice(whiteOffset, whiteOffset + 4))).toEqual([255, 255, 255, 255]);
    const blackOffset = (1 * 2 + 1) * 4;
    expect(Array.from(rgba.slice(blackOffset, blackOffset + 4))).toEqual([0, 0, 0, 255]);
  });
});
