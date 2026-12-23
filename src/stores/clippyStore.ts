import { create } from "zustand";
import { persist } from "zustand/middleware";
import { z } from "zod";
import type { ClippyMessage } from "@/content/clippy/messages";
import { createValidatedPersistStorage } from "@/features/persistence/validated-storage";
import type { ClippyFrequency } from "@/features/clippy/engine";

export interface ClippyBubble {
  messageId: string;
  text: string;
  shownAt: number;
}

export interface ClippyPersistedState {
  enabled: boolean;
  frequency: ClippyFrequency;
  recentIds: string[];
  lastDismissedAt: number | null;
  clickCount: number;
}

export interface ClippyState extends ClippyPersistedState {
  bubble: ClippyBubble | null;
  setEnabled: (enabled: boolean) => void;
  setFrequency: (frequency: ClippyFrequency) => void;
  showMessage: (message: ClippyMessage) => void;
  hideBubble: () => void;
  dismissBubble: () => void;
  recordRecent: (messageId: string) => void;
  incrementClickCount: () => number;
  resetClippy: () => void;
}

const clippyPersistedSchema = z.object({
  enabled: z.boolean(),
  frequency: z.enum(["rare", "normal", "chatty"]),
  recentIds: z.array(z.string().min(1)).max(30),
  lastDismissedAt: z.number().finite().nonnegative().nullable(),
  clickCount: z.number().int().min(0).max(100000),
});

const CLIPPY_STORAGE_KEY = "mohsen-os:clippy:v1";
const MAX_RECENT_MESSAGES = 12;

const DEFAULTS: ClippyPersistedState = {
  enabled: true,
  frequency: "normal",
  recentIds: [],
  lastDismissedAt: null,
  clickCount: 0,
};

export const useClippyStore = create<ClippyState>()(
  persist<ClippyState, [], [], ClippyPersistedState>(
    (set, get) => ({
      ...DEFAULTS,
      bubble: null,
      setEnabled: (enabled) =>
        set({ enabled, bubble: enabled ? get().bubble : null }),
      setFrequency: (frequency) => set({ frequency }),
      showMessage: (message) =>
        set((state) => ({
          bubble: { messageId: message.id, text: message.text, shownAt: Date.now() },
          recentIds: [...state.recentIds.filter((id) => id !== message.id), message.id].slice(
            -MAX_RECENT_MESSAGES,
          ),
        })),
      hideBubble: () => set({ bubble: null }),
      dismissBubble: () => set({ bubble: null, lastDismissedAt: Date.now() }),
      recordRecent: (messageId) =>
        set((state) => ({
          recentIds: [...state.recentIds.filter((id) => id !== messageId), messageId].slice(
            -MAX_RECENT_MESSAGES,
          ),
        })),
      incrementClickCount: () => {
        const next = get().clickCount + 1;
        set({ clickCount: next });
        return next;
      },
      resetClippy: () => set({ ...DEFAULTS, bubble: null }),
    }),
    {
      name: CLIPPY_STORAGE_KEY,
      version: 1,
      storage: createValidatedPersistStorage<ClippyPersistedState>(
        CLIPPY_STORAGE_KEY,
        clippyPersistedSchema,
      ),
      partialize: (state): ClippyPersistedState => ({
        enabled: state.enabled,
        frequency: state.frequency,
        recentIds: state.recentIds,
        lastDismissedAt: state.lastDismissedAt,
        clickCount: state.clickCount,
      }),
      onRehydrateStorage: () => (_state, error) => {
        if (error) {
          console.error("[clippy] Failed to restore preferences. Defaults are being used.", error);
        }
      },
    },
  ),
);
