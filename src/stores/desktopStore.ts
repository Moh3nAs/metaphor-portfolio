import { create } from "zustand";
import { persist } from "zustand/middleware";
import { z } from "zod";
import type { EasterEggId } from "@/content/easter-eggs/registry";
import {
  clampIconPosition,
  DESKTOP_GRID,
  desktopIcons,
  getDefaultIconPosition,
  type IconPoint,
} from "@/config/desktop-icons";
import { createValidatedPersistStorage } from "@/features/persistence/validated-storage";

export interface DesktopViewport {
  width: number;
  height: number;
}

export interface DesktopPersistedState {
  positions: Record<string, IconPoint>;
  labels: Record<string, string>;
  unlockedEggs: EasterEggId[];
}

export interface DesktopState extends DesktopPersistedState {
  hasHydrated: boolean;
  refreshNonce: number;
  setIconPosition: (iconId: string, position: IconPoint, viewport?: DesktopViewport) => void;
  resetIconPosition: (iconId: string) => void;
  arrangeIcons: (viewport: DesktopViewport, visibleIconIds: string[]) => void;
  renameIcon: (iconId: string, label: string) => void;
  unlockEgg: (eggId: EasterEggId) => boolean;
  refreshDesktop: (viewport?: DesktopViewport) => void;
  markHydrated: () => void;
}

const eggSchema = z.enum(["konami", "terminal-sudo", "terminal-coffee", "clippy-fan"]);

const desktopPersistedSchema = z.object({
  positions: z.record(
    z.string(),
    z.object({ x: z.number().finite().min(-2000).max(10000), y: z.number().finite().min(-2000).max(10000) }),
  ),
  labels: z.record(z.string(), z.string().trim().min(1).max(36)),
  unlockedEggs: z.array(eggSchema),
});

const DESKTOP_STORAGE_KEY = "mohsen-os:desktop:v1";

export const useDesktopStore = create<DesktopState>()(
  persist<DesktopState, [], [], DesktopPersistedState>(
    (set, get) => ({
      positions: {},
      labels: {},
      unlockedEggs: [],
      hasHydrated: false,
      refreshNonce: 0,
      setIconPosition: (iconId, position, viewport) =>
        set((state) => ({
          positions: {
            ...state.positions,
            [iconId]: viewport
              ? clampIconPosition(position, viewport.width, viewport.height)
              : {
                  x: Math.round(position.x),
                  y: Math.round(position.y),
                },
          },
        })),
      resetIconPosition: (iconId) =>
        set((state) => {
          const nextPositions = { ...state.positions };
          delete nextPositions[iconId];
          return { positions: nextPositions };
        }),
      arrangeIcons: (viewport, visibleIconIds) => {
        const nextPositions: Record<string, IconPoint> = {};
        visibleIconIds.forEach((iconId, index) => {
          const point = getDefaultIconPosition(index, viewport.height);
          nextPositions[iconId] = clampIconPosition(point, viewport.width, viewport.height);
        });
        set({ positions: nextPositions });
      },
      renameIcon: (iconId, label) => {
        const icon = desktopIcons.find((entry) => entry.id === iconId);
        const trimmed = label.trim().slice(0, 36);
        if (!icon || !icon.renamable || trimmed.length === 0) return;
        set((state) => ({
          labels: { ...state.labels, [iconId]: trimmed },
        }));
      },
      unlockEgg: (eggId) => {
        if (get().unlockedEggs.includes(eggId)) return false;
        set((state) => ({ unlockedEggs: [...state.unlockedEggs, eggId] }));
        return true;
      },
      refreshDesktop: (viewport) =>
        set((state) => ({
          refreshNonce: state.refreshNonce + 1,
          positions: viewport
            ? Object.fromEntries(
                Object.entries(state.positions).map(([iconId, point]) => [
                  iconId,
                  clampIconPosition(point, viewport.width, viewport.height),
                ]),
              )
            : state.positions,
        })),
      markHydrated: () => set({ hasHydrated: true }),
    }),
    {
      name: DESKTOP_STORAGE_KEY,
      version: 1,
      storage: createValidatedPersistStorage<DesktopPersistedState>(
        DESKTOP_STORAGE_KEY,
        desktopPersistedSchema,
      ),
      partialize: (state): DesktopPersistedState => ({
        positions: state.positions,
        labels: state.labels,
        unlockedEggs: state.unlockedEggs,
      }),
      onRehydrateStorage: () => (state, error) => {
        if (error) {
          console.error("[desktop] Failed to restore desktop layout. Defaults are being used.", error);
        }
        state?.markHydrated();
      },
    },
  ),
);

export { DESKTOP_GRID };
