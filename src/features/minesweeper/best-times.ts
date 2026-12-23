import { z } from "zod";
import { DIFFICULTY_ORDER, type DifficultyId } from "@/features/minesweeper/engine";

export const MINESWEEPER_BEST_TIMES_KEY = "mohsen-os:minesweeper-best:v1";

const secondsSchema = z.number().finite().positive().max(100_000);

const bestTimesSchema = z.object({
  beginner: secondsSchema.optional(),
  intermediate: secondsSchema.optional(),
  expert: secondsSchema.optional(),
});

export type BestTimes = Partial<Record<DifficultyId, number>>;

function getStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch (error) {
    console.warn("[minesweeper] Browser storage is unavailable; best times cannot be saved.", error);
    return null;
  }
}

/** Loads and validates stored best times (in seconds). Invalid data is discarded. */
export function loadBestTimes(): BestTimes {
  const storage = getStorage();
  if (!storage) return {};
  let raw: string | null;
  try {
    raw = storage.getItem(MINESWEEPER_BEST_TIMES_KEY);
  } catch (error) {
    console.warn("[minesweeper] Could not read best times.", error);
    return {};
  }
  if (raw === null) return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    console.warn("[minesweeper] Best times are not valid JSON and were discarded.", error);
    storage.removeItem(MINESWEEPER_BEST_TIMES_KEY);
    return {};
  }
  const result = bestTimesSchema.safeParse(parsed);
  if (!result.success) {
    console.warn("[minesweeper] Best times failed validation and were discarded.", result.error.issues);
    storage.removeItem(MINESWEEPER_BEST_TIMES_KEY);
    return {};
  }
  const best: BestTimes = {};
  for (const difficulty of DIFFICULTY_ORDER) {
    const value = result.data[difficulty];
    if (value !== undefined) best[difficulty] = Math.ceil(value);
  }
  return best;
}

export interface RecordBestResult {
  best: number;
  isNewBest: boolean;
  persisted: boolean;
}

/**
 * Records a winning time if it beats the stored best. Always reports the best
 * known time and whether it could be persisted, so the UI can be honest when
 * browser storage is unavailable.
 */
export function recordBestTime(
  difficulty: DifficultyId,
  seconds: number,
  existing: BestTimes,
): RecordBestResult {
  const rounded = Math.max(1, Math.ceil(seconds));
  const previous = existing[difficulty];
  if (previous !== undefined && previous <= rounded) {
    return { best: previous, isNewBest: false, persisted: true };
  }
  const next: BestTimes = { ...existing, [difficulty]: rounded };
  const storage = getStorage();
  if (!storage) return { best: rounded, isNewBest: true, persisted: false };
  try {
    storage.setItem(MINESWEEPER_BEST_TIMES_KEY, JSON.stringify(next));
    return { best: rounded, isNewBest: true, persisted: true };
  } catch (error) {
    console.warn("[minesweeper] Could not save the new best time.", error);
    return { best: rounded, isNewBest: true, persisted: false };
  }
}
