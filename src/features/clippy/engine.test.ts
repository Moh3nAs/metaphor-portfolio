import { describe, expect, it } from "vitest";
import { clippyMessages } from "@/content/clippy/messages";
import {
  CLIPPY_FREQUENCIES,
  getClippyTiming,
  selectClippyMessage,
} from "@/features/clippy/engine";

const neverRare = () => 0.99;
const alwaysFirst = () => 0;

/** Skips the rare-message roll, then picks the first candidate. */
function noRareThenFirst(): () => number {
  let call = 0;
  return () => {
    call += 1;
    return call === 1 ? 0.99 : 0;
  };
}

describe("Clippy message engine", () => {
  it("prefers contextual messages for the active application", () => {
    const message = selectClippyMessage({
      context: "notepad",
      trigger: "context",
      random: noRareThenFirst(),
    });
    expect(message?.context).toBe("notepad");
    expect(message?.trigger).toBe("context");
  });

  it("skips recently shown messages while fresh ones exist", () => {
    const contextMessages = clippyMessages.filter(
      (entry) => entry.context === "notepad" && entry.trigger === "context",
    );
    expect(contextMessages.length).toBeGreaterThanOrEqual(2);
    const recent = contextMessages.slice(0, -1).map((entry) => entry.id);
    const message = selectClippyMessage({
      context: "notepad",
      recentIds: recent,
      random: noRareThenFirst(),
    });
    const last = contextMessages[contextMessages.length - 1];
    expect(message?.id).toBe(last?.id);
    expect(recent).not.toContain(message?.id);
  });

  it("repeats a contextual message only after newer global messages were exhausted", () => {
    const recent = clippyMessages
      .filter((entry) => entry.context === "notepad" || entry.context === "any")
      .map((entry) => entry.id);
    const message = selectClippyMessage({
      context: "notepad",
      recentIds: recent,
      random: noRareThenFirst(),
    });
    expect(message).not.toBeNull();
    expect(message?.context).toBe("notepad");
  });

  it("falls back to a global message when the context has no dedicated messages", () => {
    const message = selectClippyMessage({
      context: "desktop",
      trigger: "click",
      recentIds: clippyMessages
        .filter((entry) => entry.trigger === "click")
        .map((entry) => entry.id),
      random: alwaysFirst,
    });
    expect(message).not.toBeNull();
    expect(message?.trigger).toBe("click");
  });

  it("never selects desktop-only messages while inside an app", () => {
    for (let index = 0; index < 20; index += 1) {
      const message = selectClippyMessage({
        context: "terminal",
        trigger: "context",
        random: () => 0.5,
        recentIds: clippyMessages
          .filter((entry) => entry.context === "terminal")
          .map((entry) => entry.id),
      });
      expect(message?.context).not.toBe("desktop");
    }
  });

  it("picks a click message for the click trigger", () => {
    const message = selectClippyMessage({
      context: "about",
      trigger: "click",
      random: alwaysFirst,
    });
    expect(message?.trigger).toBe("click");
  });

  it("can surface a rare hint only on contextual automatic triggers", () => {
    const rare = selectClippyMessage({
      context: "about",
      trigger: "context",
      random: alwaysFirst,
    });
    expect(rare?.trigger).toBe("rare");

    const click = selectClippyMessage({
      context: "about",
      trigger: "click",
      random: alwaysFirst,
    });
    expect(click?.trigger).toBe("click");
  });

  it("allows rare hints based on the configured probability", () => {
    const message = selectClippyMessage({
      context: "about",
      trigger: "context",
      random: neverRare,
    });
    expect(message?.trigger).not.toBe("rare");
  });

  it("never returns null for supported contexts and triggers", () => {
    const contexts = ["desktop", "about", "notepad", "terminal", "secret"] as const;
    for (const context of contexts) {
      for (const trigger of ["context", "click", "rare"] as const) {
        const message = selectClippyMessage({
          context,
          trigger,
          random: neverRare,
          recentIds: clippyMessages.map((entry) => entry.id),
        });
        expect(message).not.toBeNull();
        expect(message?.trigger).toBe(trigger);
      }
    }
  });

  it("exposes stricter timing for quieter frequencies", () => {
    expect(CLIPPY_FREQUENCIES.rare.delayMs).toBeGreaterThan(CLIPPY_FREQUENCIES.normal.delayMs);
    expect(CLIPPY_FREQUENCIES.normal.delayMs).toBeGreaterThan(CLIPPY_FREQUENCIES.chatty.delayMs);
    expect(CLIPPY_FREQUENCIES.rare.cooldownMs).toBeGreaterThan(
      CLIPPY_FREQUENCIES.chatty.cooldownMs,
    );
    expect(CLIPPY_FREQUENCIES.rare.rareChance).toBeLessThan(
      CLIPPY_FREQUENCIES.chatty.rareChance,
    );
  });

  it("computes the remaining cooldown after a dismissal", () => {
    expect(getClippyTiming("normal", null, 1000)).toEqual({
      delayMs: CLIPPY_FREQUENCIES.normal.delayMs,
      cooldownRemainingMs: 0,
    });
    const during = getClippyTiming("normal", 1000, 5000);
    expect(during.cooldownRemainingMs).toBe(
      CLIPPY_FREQUENCIES.normal.cooldownMs - 4000,
    );
    expect(getClippyTiming("normal", 1000, 1000 + 90000).cooldownRemainingMs).toBe(0);
  });
});
