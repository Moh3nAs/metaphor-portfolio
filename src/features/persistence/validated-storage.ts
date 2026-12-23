import { z } from "zod";
import type { PersistStorage, StorageValue } from "zustand/middleware";

const storageEnvelopeSchema = z.object({
  state: z.unknown(),
  version: z.number().optional(),
});

/**
 * PersistStorage adapter that validates the persisted state with Zod before
 * Zustand hydrates. Corrupt or outdated payloads are removed instead of being
 * trusted, and storage failures (private mode, quota, disabled storage) are
 * reported without crashing the OS.
 */
export function createValidatedPersistStorage<PersistedState>(
  storageKey: string,
  stateSchema: z.ZodType<PersistedState>,
): PersistStorage<PersistedState> {
  const remove = (): void => {
    try {
      window.localStorage.removeItem(storageKey);
    } catch (error) {
      console.warn(`[persistence] Could not remove "${storageKey}" from localStorage.`, error);
    }
  };

  return {
    getItem(name): StorageValue<PersistedState> | null {
      // During server rendering there is no browser storage. This is expected
      // and must not produce warnings; the client rehydrates after mount.
      if (typeof window === "undefined") return null;
      let raw: string | null;
      try {
        raw = window.localStorage.getItem(name);
      } catch (error) {
        console.warn(`[persistence] localStorage is unavailable for "${name}".`, error);
        return null;
      }
      if (raw === null) return null;

      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch (error) {
        console.warn(`[persistence] Ignoring malformed JSON in "${name}".`, error);
        remove();
        return null;
      }

      const envelope = storageEnvelopeSchema.safeParse(parsed);
      if (!envelope.success) {
        console.warn(`[persistence] Ignoring unexpected payload shape in "${name}".`, envelope.error.message);
        remove();
        return null;
      }

      const state = stateSchema.safeParse(envelope.data.state);
      if (!state.success) {
        console.warn(`[persistence] Ignoring outdated or invalid state in "${name}".`, state.error.message);
        remove();
        return null;
      }

      return {
        state: state.data,
        ...(envelope.data.version === undefined ? {} : { version: envelope.data.version }),
      };
    },

    setItem(name, value): void {
      if (typeof window === "undefined") return;
      try {
        window.localStorage.setItem(name, JSON.stringify(value));
      } catch (error) {
        console.warn(`[persistence] Could not save "${name}" to localStorage.`, error);
      }
    },

    removeItem(name): void {
      if (typeof window === "undefined") return;
      try {
        window.localStorage.removeItem(name);
      } catch (error) {
        console.warn(`[persistence] Could not remove "${name}" from localStorage.`, error);
      }
    },
  };
}
