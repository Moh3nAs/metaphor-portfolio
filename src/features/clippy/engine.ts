import {
  clippyMessages,
  type ClippyContext,
  type ClippyMessage,
  type ClippyTrigger,
} from "@/content/clippy/messages";

export type ClippyFrequency = "rare" | "normal" | "chatty";

export interface ClippyFrequencyConfig {
  /** Wait before an automatic contextual message appears. */
  delayMs: number;
  /** Minimum time after a dismissal before another automatic message may appear. */
  cooldownMs: number;
  /** Probability that an eligible automatic message is a rare hint. */
  rareChance: number;
  /** How many recently shown ids are excluded from selection. */
  memory: number;
}

export const CLIPPY_FREQUENCIES: Record<ClippyFrequency, ClippyFrequencyConfig> = {
  rare: { delayMs: 22000, cooldownMs: 30000, rareChance: 0.06, memory: 6 },
  normal: { delayMs: 12000, cooldownMs: 20000, rareChance: 0.09, memory: 7 },
  chatty: { delayMs: 6500, cooldownMs: 8000, rareChance: 0.12, memory: 8 },
};

export interface SelectClippyMessageOptions {
  context: ClippyContext;
  trigger?: ClippyTrigger;
  frequency?: ClippyFrequency;
  recentIds?: readonly string[];
  /** Injectable for deterministic unit tests. */
  random?: () => number;
}

function pickRandom<T>(items: readonly T[], random: () => number): T | null {
  if (items.length === 0) return null;
  const index = Math.min(items.length - 1, Math.max(0, Math.floor(random() * items.length)));
  return items[index] ?? null;
}

/**
 * Pure rule-based message selection. Context-specific candidates are preferred
 * over global ones, recently used messages are skipped, and rare hints only
 * appear when the trigger is contextual.
 */
export function selectClippyMessage(options: SelectClippyMessageOptions): ClippyMessage | null {
  const {
    context,
    trigger = "context",
    frequency = "normal",
    recentIds = [],
    random = Math.random,
  } = options;

  const config = CLIPPY_FREQUENCIES[frequency];
  const recent = recentIds.slice(-config.memory);
  const isFresh = (message: ClippyMessage) => !recent.includes(message.id);

  if (trigger === "context") {
    const rareCandidates = clippyMessages.filter(
      (message) => message.trigger === "rare" && isFresh(message),
    );
    if (rareCandidates.length > 0 && random() < config.rareChance) {
      const rarePick = pickRandom(rareCandidates, random);
      if (rarePick) return rarePick;
    }
  }

  const pool = clippyMessages.filter(
    (message) => message.trigger === trigger && (context === "desktop" || message.context !== "desktop"),
  );

  if (trigger === "click" || trigger === "rare") {
    const freshAny = pool.filter((message) => message.context === "any" && isFresh(message));
    const anyPool = freshAny.length > 0 ? freshAny : pool.filter((message) => message.context === "any");
    return pickRandom(anyPool.length > 0 ? anyPool : pool, random);
  }

  const contextual = pool.filter((message) => message.context === context);
  const freshContextual = contextual.filter(isFresh);
  if (freshContextual.length > 0) return pickRandom(freshContextual, random);

  const globalMessages = pool.filter((message) => message.context === "any");
  const freshGlobal = globalMessages.filter(isFresh);
  const fallbackPool =
    freshGlobal.length > 0
      ? freshGlobal
      : freshContextual.length > 0
        ? freshContextual
        : contextual.length > 0
          ? contextual
          : globalMessages;

  return pickRandom(fallbackPool, random);
}

export function getClippyTiming(
  frequency: ClippyFrequency,
  lastDismissedAt: number | null,
  now: number = Date.now(),
): { delayMs: number; cooldownRemainingMs: number } {
  const config = CLIPPY_FREQUENCIES[frequency];
  const cooldownRemainingMs =
    lastDismissedAt === null ? 0 : Math.max(0, lastDismissedAt + config.cooldownMs - now);
  return { delayMs: config.delayMs, cooldownRemainingMs };
}
