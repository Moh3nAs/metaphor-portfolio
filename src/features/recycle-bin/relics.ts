import { z } from "zod";

export interface Relic {
  id: string;
  name: string;
  kind: string;
  size: string;
  /** Playful description shown in the bin. */
  epitaph: string;
  /** The professional reason it belongs in the bin. */
  lesson: string;
}

export const relics: Relic[] = [
  {
    id: "table-layout",
    name: "table-layout-2003.html",
    kind: "HTML",
    size: "84 KB",
    epitaph: "Layout tables nested four levels deep, held together by spacer GIFs.",
    lesson: "Semantic structure and CSS layout are easier to maintain and far kinder to screen readers.",
  },
  {
    id: "ie6-hacks",
    name: "ie6-hacks.css",
    kind: "Stylesheet",
    size: "12 KB",
    epitaph: "Star hacks, underscore hacks and a comment that just says 'DO NOT TOUCH'.",
    lesson: "Feature detection and progressive enhancement beat browser sniffing.",
  },
  {
    id: "jquery-spaghetti",
    name: "jquery-spaghetti.js",
    kind: "Script",
    size: "118 KB",
    epitaph: "One 2,400-line file. Every function reaches into every other function's DOM.",
    lesson: "Small, typed modules with clear boundaries are easier to change and to delete.",
  },
  {
    id: "index-final-v2",
    name: "index-final-FINAL-v2.html",
    kind: "HTML",
    size: "57 KB",
    epitaph: "Fourteen near-identical copies. Nobody knows which one is live.",
    lesson: "Version control ends filename archaeology and makes every change reversible.",
  },
  {
    id: "comic-sans",
    name: "comic-sans-everywhere.css",
    kind: "Stylesheet",
    size: "1 KB",
    epitaph: "* { font-family: 'Comic Sans MS', cursive; } — applied to a bank dashboard.",
    lesson: "Typography belongs to a design system, not to a wildcard selector.",
  },
  {
    id: "div-soup",
    name: "div-soup.zip",
    kind: "Archive",
    size: "3.1 MB",
    epitaph: "380 nested divs standing in for a header, a nav and a main.",
    lesson: "Landmarks and native elements give assistive technology real structure for free.",
  },
  {
    id: "fixed-width-960",
    name: "fixed-width-960.txt",
    kind: "Text file",
    size: "512 B",
    epitaph: "\"Best viewed at 1024 × 768\" — a promise that aged poorly.",
    lesson: "Responsive layouts meet people on the devices they actually use.",
  },
  {
    id: "alert-debug",
    name: "alert-debug.log",
    kind: "Log",
    size: "9 KB",
    epitaph: "Ninety-one leftover alert('here') calls shipped to production. Allegedly.",
    lesson: "Explicit validation, error states and real logging beat console archaeology.",
  },
];

const relicIds = relics.map((relic) => relic.id);
const relicIdSet = new Set(relicIds);

export const RECYCLE_BIN_STORAGE_KEY = "mohsen-os:recycle-bin:v1";

const binStateSchema = z.object({
  inBin: z.array(z.string()).max(64),
  restored: z.array(z.string()).max(64),
});

export interface BinState {
  /** Relic ids currently in the bin. */
  inBin: string[];
  /** Relic ids the visitor restored to the nostalgia shelf. */
  restored: string[];
}

export function getDefaultBinState(): BinState {
  return { inBin: [...relicIds], restored: [] };
}

function uniqueKnown(ids: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const id of ids) {
    if (relicIdSet.has(id) && !seen.has(id)) {
      seen.add(id);
      result.push(id);
    }
  }
  return result;
}

/** Removes duplicates, unknown ids and any item listed in both lists. */
export function normalizeBinState(input: BinState): BinState {
  const restored = uniqueKnown(input.restored);
  const restoredSet = new Set(restored);
  const inBin = uniqueKnown(input.inBin).filter((id) => !restoredSet.has(id));
  return { inBin, restored };
}

function getStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch (error) {
    console.warn("[recycle-bin] Browser storage is unavailable.", error);
    return null;
  }
}

/** Loads and validates the bin. Missing or malformed data falls back to defaults. */
export function loadBinState(): BinState {
  const storage = getStorage();
  if (!storage) return getDefaultBinState();
  let raw: string | null;
  try {
    raw = storage.getItem(RECYCLE_BIN_STORAGE_KEY);
  } catch (error) {
    console.warn("[recycle-bin] Could not read the saved bin state.", error);
    return getDefaultBinState();
  }
  if (raw === null) return getDefaultBinState();
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    console.warn("[recycle-bin] Saved bin state is not valid JSON and was discarded.", error);
    storage.removeItem(RECYCLE_BIN_STORAGE_KEY);
    return getDefaultBinState();
  }
  const result = binStateSchema.safeParse(parsed);
  if (!result.success) {
    console.warn("[recycle-bin] Saved bin state failed validation and was discarded.", result.error.issues);
    storage.removeItem(RECYCLE_BIN_STORAGE_KEY);
    return getDefaultBinState();
  }
  return normalizeBinState(result.data);
}

/** Persists the bin state. Returns false when browser storage is unavailable. */
export function saveBinState(state: BinState): boolean {
  const storage = getStorage();
  if (!storage) return false;
  const normalized = normalizeBinState(state);
  try {
    storage.setItem(RECYCLE_BIN_STORAGE_KEY, JSON.stringify(normalized));
    return true;
  } catch (error) {
    console.warn("[recycle-bin] Could not save the bin state.", error);
    return false;
  }
}
