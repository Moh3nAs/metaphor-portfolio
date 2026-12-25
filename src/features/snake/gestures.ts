import type { Direction } from "./engine";

export const SWIPE_THRESHOLD_PX = 24;

/**
 * Translates a swipe delta into the dominant direction once the gesture has
 * travelled far enough. Returns null for taps and small jitter.
 */
export function directionFromSwipe(
  dx: number,
  dy: number,
  threshold: number = SWIPE_THRESHOLD_PX,
): Direction | null {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) return null;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "right" : "left";
  return dy > 0 ? "down" : "up";
}
