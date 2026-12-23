import { describe, expect, it, vi } from "vitest";
import {
  SNAKE_HIGH_SCORE_KEY,
  loadSnakeHighScore,
  saveSnakeHighScore,
} from "@/features/snake/storage";

describe("Snake high score storage", () => {
  it("defaults to zero when nothing is stored", () => {
    expect(loadSnakeHighScore()).toBe(0);
  });

  it("saves rounded scores and loads them back", () => {
    expect(saveSnakeHighScore(120.4)).toBe(true);
    expect(loadSnakeHighScore()).toBe(120);
    expect(window.localStorage.getItem(SNAKE_HIGH_SCORE_KEY)).toBe(
      JSON.stringify({ highScore: 120 }),
    );
  });

  it("clamps negative scores to zero", () => {
    expect(saveSnakeHighScore(-10)).toBe(true);
    expect(loadSnakeHighScore()).toBe(0);
  });

  it("discards malformed JSON", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    window.localStorage.setItem(SNAKE_HIGH_SCORE_KEY, "not-json");
    expect(loadSnakeHighScore()).toBe(0);
    expect(window.localStorage.getItem(SNAKE_HIGH_SCORE_KEY)).toBeNull();
    expect(warn).toHaveBeenCalled();
  });

  it("discards invalid score payloads", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    window.localStorage.setItem(SNAKE_HIGH_SCORE_KEY, JSON.stringify({ highScore: -5 }));
    expect(loadSnakeHighScore()).toBe(0);
    expect(window.localStorage.getItem(SNAKE_HIGH_SCORE_KEY)).toBeNull();

    window.localStorage.setItem(SNAKE_HIGH_SCORE_KEY, JSON.stringify({ highScore: 1.5 }));
    expect(loadSnakeHighScore()).toBe(0);
    expect(warn).toHaveBeenCalled();
  });

  it("reports failure when saving is not possible", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    expect(saveSnakeHighScore(50)).toBe(false);
    expect(warn).toHaveBeenCalled();
  });
});
