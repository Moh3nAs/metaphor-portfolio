import { create } from "zustand";
import { persist } from "zustand/middleware";
import { z } from "zod";
import { DEFAULT_WALLPAPER, type WallpaperId } from "@/config/wallpapers";
import { createValidatedPersistStorage } from "@/features/persistence/validated-storage";

export type ThemeId = "classic" | "midnight";
export type MotionPreference = "system" | "full" | "reduced";
export type Locale = "en";

export interface Preferences {
  wallpaper: WallpaperId;
  theme: ThemeId;
  soundEnabled: boolean;
  motion: MotionPreference;
  largeText: boolean;
  highContrast: boolean;
  bootCompleted: boolean;
  locale: Locale;
  maxWindows: number;
}

export const DEFAULT_PREFERENCES: Preferences = {
  wallpaper: DEFAULT_WALLPAPER,
  theme: "classic",
  soundEnabled: true,
  motion: "system",
  largeText: false,
  highContrast: false,
  bootCompleted: false,
  locale: "en",
  maxWindows: 8,
};

const wallpaperSchema = z.enum(["emerald-hills", "mountain-dawn", "midnight-city", "desert-dusk"]);

export const preferencesSchema = z.object({
  wallpaper: wallpaperSchema,
  theme: z.enum(["classic", "midnight"]),
  soundEnabled: z.boolean(),
  motion: z.enum(["system", "full", "reduced"]),
  largeText: z.boolean(),
  highContrast: z.boolean(),
  bootCompleted: z.boolean(),
  locale: z.literal("en"),
  maxWindows: z.number().int().min(3).max(12),
});

export type SettingsState = Preferences & {
  hasHydrated: boolean;
  setWallpaper: (wallpaper: WallpaperId) => void;
  setTheme: (theme: ThemeId) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setMotion: (motion: MotionPreference) => void;
  setLargeText: (enabled: boolean) => void;
  setHighContrast: (enabled: boolean) => void;
  setBootCompleted: (completed: boolean) => void;
  setMaxWindows: (limit: number) => void;
  resetPreferences: () => void;
  markHydrated: () => void;
};

const SETTINGS_STORAGE_KEY = "mohsen-os:settings:v1";

export const useSettingsStore = create<SettingsState>()(
  persist<SettingsState, [], [], Preferences>(
    (set) => ({
      ...DEFAULT_PREFERENCES,
      hasHydrated: false,
      setWallpaper: (wallpaper) => set({ wallpaper }),
      setTheme: (theme) => set({ theme }),
      setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
      setMotion: (motion) => set({ motion }),
      setLargeText: (largeText) => set({ largeText }),
      setHighContrast: (highContrast) => set({ highContrast }),
      setBootCompleted: (bootCompleted) => set({ bootCompleted }),
      setMaxWindows: (maxWindows) =>
        set({
          maxWindows: Number.isFinite(maxWindows)
            ? Math.min(12, Math.max(3, Math.round(maxWindows)))
            : DEFAULT_PREFERENCES.maxWindows,
        }),
      resetPreferences: () =>
        set((state) => ({
          ...DEFAULT_PREFERENCES,
          bootCompleted: state.bootCompleted,
        })),
      markHydrated: () => set({ hasHydrated: true }),
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      version: 1,
      storage: createValidatedPersistStorage<Preferences>(SETTINGS_STORAGE_KEY, preferencesSchema),
      partialize: (state): Preferences => ({
        wallpaper: state.wallpaper,
        theme: state.theme,
        soundEnabled: state.soundEnabled,
        motion: state.motion,
        largeText: state.largeText,
        highContrast: state.highContrast,
        bootCompleted: state.bootCompleted,
        locale: state.locale,
        maxWindows: state.maxWindows,
      }),
      onRehydrateStorage: () => (state, error) => {
        if (error) {
          console.error("[settings] Failed to restore preferences. Defaults are being used.", error);
        }
        state?.markHydrated();
      },
    },
  ),
);
