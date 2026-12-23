import { describe, expect, it, vi } from "vitest";
import {
  MINESWEEPER_BEST_TIMES_KEY,
  loadBestTimes,
  recordBestTime,
} from "@/features/minesweeper/best-times";

describe("Minesweeper best times", () => {
  it("defaults to an empty record", () => {
    expect(loadBestTimes()).toEqual({});
  });

  it("rounds stored fractional times up and drops unknown difficulties", () => {
    window.localStorage.setItem(
      MINESWEEPER_BEST_TIMES_KEY,
      JSON.stringify({ beginner: 12.2, expert: 240, impossible: 1 }),
    );
    expect(loadBestTimes()).toEqual({ beginner: 13, expert: 240 });
  });

  it("records a first best time and ignores slower attempts", () => {
    const first = recordBestTime("beginner", 42.1, {});
    expect(first).toEqual({ best: 43, isNewBest: true, persisted: true });
    expect(loadBestTimes()).toEqual({ beginner: 43 });

    const slower = recordBestTime("beginner", 60, loadBestTimes());
    expect(slower).toEqual({ best: 43, isNewBest: false, persisted: true });
    expect(loadBestTimes()).toEqual({ beginner: 43 });

    const faster = recordBestTime("beginner", 30.2, loadBestTimes());
    expect(faster).toEqual({ best: 31, isNewBest: true, persisted: true });
    expect(loadBestTimes()).toEqual({ beginner: 31 });
  });

  it("keeps best times per difficulty", () => {
    recordBestTime("beginner", 20, {});
    const expert = recordBestTime("expert", 150, loadBestTimes());
    expect(expert.best).toBe(150);
    expect(loadBestTimes()).toEqual({ beginner: 20, expert: 150 });
  });

  it("never records less than one second", () => {
    expect(recordBestTime("intermediate", 0.1, {}).best).toBe(1);
  });

  it("discards malformed or invalid saved data", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    window.localStorage.setItem(MINESWEEPER_BEST_TIMES_KEY, "{oops");
    expect(loadBestTimes()).toEqual({});
    expect(window.localStorage.getItem(MINESWEEPER_BEST_TIMES_KEY)).toBeNull();

    window.localStorage.setItem(
      MINESWEEPER_BEST_TIMES_KEY,
      JSON.stringify({ beginner: -5 }),
    );
    expect(loadBestTimes()).toEqual({});
    expect(window.localStorage.getItem(MINESWEEPER_BEST_TIMES_KEY)).toBeNull();
    expect(warn).toHaveBeenCalled();
  });

  it("reports when persistence failed while still returning the best time", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    const result = recordBestTime("beginner", 15, {});
    expect(result).toEqual({ best: 15, isNewBest: true, persisted: false });
    expect(warn).toHaveBeenCalled();
  });
});
