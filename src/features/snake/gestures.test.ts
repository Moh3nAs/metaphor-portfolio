import { describe, expect, it } from "vitest";
import { directionFromSwipe, SWIPE_THRESHOLD_PX } from "./gestures";

describe("directionFromSwipe", () => {
  it("ignores taps and movement below the threshold", () => {
    expect(directionFromSwipe(0, 0)).toBeNull();
    expect(directionFromSwipe(SWIPE_THRESHOLD_PX - 1, 0)).toBeNull();
    expect(directionFromSwipe(0, -(SWIPE_THRESHOLD_PX - 1))).toBeNull();
  });

  it("maps each cardinal swipe to its direction", () => {
    expect(directionFromSwipe(SWIPE_THRESHOLD_PX, 0)).toBe("right");
    expect(directionFromSwipe(-SWIPE_THRESHOLD_PX, 0)).toBe("left");
    expect(directionFromSwipe(0, SWIPE_THRESHOLD_PX)).toBe("down");
    expect(directionFromSwipe(0, -SWIPE_THRESHOLD_PX)).toBe("up");
  });

  it("uses the larger axis for diagonal swipes", () => {
    expect(directionFromSwipe(40, 20)).toBe("right");
    expect(directionFromSwipe(-15, -50)).toBe("up");
    expect(directionFromSwipe(20, 45)).toBe("down");
    expect(directionFromSwipe(-40, 25)).toBe("left");
  });
});
