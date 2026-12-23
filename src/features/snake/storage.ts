import { z } from "zod";

export const SNAKE_HIGH_SCORE_KEY = "mohsen-os:snake-highscore:v1";

const snakeScoreSchema = z.object({
  highScore: z.number().int().min(0).max(1_000_000),
});

function getStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch (error) {
    console.warn("[snake] Browser storage is unavailable; high score cannot be saved.", error);
    return null;
  }
}

/** Loads and validates the stored high score. Invalid data is discarded. */
export function loadSnakeHighScore(): number {
  const storage = getStorage();
  if (!storage) return 0;
  let raw: string | null;
  try {
    raw = storage.getItem(SNAKE_HIGH_SCORE_KEY);
  } catch (error) {
    console.warn("[snake] Could not read the high score.", error);
    return 0;
  }
  if (raw === null) return 0;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    console.warn("[snake] High score is not valid JSON and was discarded.", error);
    storage.removeItem(SNAKE_HIGH_SCORE_KEY);
    return 0;
  }
  const result = snakeScoreSchema.safeParse(parsed);
  if (!result.success) {
    console.warn("[snake] High score failed validation and was discarded.", result.error.issues);
    storage.removeItem(SNAKE_HIGH_SCORE_KEY);
    return 0;
  }
  return result.data.highScore;
}

/** Persists a new high score. Returns false when storage is unavailable or full. */
export function saveSnakeHighScore(highScore: number): boolean {
  const storage = getStorage();
  if (!storage) return false;
  try {
    storage.setItem(SNAKE_HIGH_SCORE_KEY, JSON.stringify({ highScore: Math.max(0, Math.round(highScore)) }));
    return true;
  } catch (error) {
    console.warn("[snake] Could not save the high score.", error);
    return false;
  }
}
