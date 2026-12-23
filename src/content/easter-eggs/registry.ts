export type EasterEggId = "konami" | "terminal-sudo" | "terminal-coffee" | "clippy-fan";

export interface EasterEggDefinition {
  id: EasterEggId;
  name: string;
  /** Shown only after discovery or in terminal responses. */
  reward: string;
  /** Unlocks the hidden Secret shortcut on the desktop when true. */
  unlocksSecret: boolean;
}

/**
 * Registry of discoverable surprises. Logic lives in `features/easter-eggs`
 * and the terminal; content lives here so new eggs are easy to add.
 */
export const easterEggs: EasterEggDefinition[] = [
  {
    id: "konami",
    name: "Retro Code",
    reward: "A hidden Secret shortcut appeared on the desktop. Use it wisely.",
    unlocksSecret: true,
  },
  {
    id: "terminal-sudo",
    name: "Hired on the Spot",
    reward: "The terminal approved your recruitment request.",
    unlocksSecret: false,
  },
  {
    id: "terminal-coffee",
    name: "Coffee Break",
    reward: "The terminal brewed a virtual coffee.",
    unlocksSecret: false,
  },
  {
    id: "clippy-fan",
    name: "Paperclip Enthusiast",
    reward: "Clippy feels appreciated. It will remember this. Probably.",
    unlocksSecret: false,
  },
];

export function getEasterEgg(id: EasterEggId): EasterEggDefinition {
  const egg = easterEggs.find((entry) => entry.id === id);
  if (!egg) {
    throw new Error(`Unknown easter egg: ${id}`);
  }
  return egg;
}

export const KONAMI_SEQUENCE = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "b",
  "a",
] as const;
