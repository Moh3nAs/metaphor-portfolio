import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_PREFERENCES,
  preferencesSchema,
  useSettingsStore,
} from "@/stores/settingsStore";

const STORAGE_KEY = "mohsen-os:settings:v1";

describe("settingsStore", () => {
  beforeEach(() => {
    useSettingsStore.setState({ ...DEFAULT_PREFERENCES, hasHydrated: false });
  });

  it("starts from safe defaults", () => {
    const state = useSettingsStore.getState();
    expect(state.wallpaper).toBe(DEFAULT_PREFERENCES.wallpaper);
    expect(state.theme).toBe("classic");
    expect(state.soundEnabled).toBe(true);
    expect(state.maxWindows).toBe(8);
    expect(state.locale).toBe("en");
  });

  it("updates individual preferences", () => {
    const store = useSettingsStore.getState();
    store.setWallpaper("midnight-city");
    store.setTheme("midnight");
    store.setSoundEnabled(false);
    store.setMotion("reduced");
    store.setLargeText(true);
    store.setHighContrast(true);
    store.setBootCompleted(true);
    const state = useSettingsStore.getState();
    expect(state.wallpaper).toBe("midnight-city");
    expect(state.theme).toBe("midnight");
    expect(state.soundEnabled).toBe(false);
    expect(state.motion).toBe("reduced");
    expect(state.largeText).toBe(true);
    expect(state.highContrast).toBe(true);
    expect(state.bootCompleted).toBe(true);
  });

  it("clamps the maximum window count between 3 and 12", () => {
    const { setMaxWindows } = useSettingsStore.getState();
    setMaxWindows(1);
    expect(useSettingsStore.getState().maxWindows).toBe(3);
    setMaxWindows(50);
    expect(useSettingsStore.getState().maxWindows).toBe(12);
    setMaxWindows(7.6);
    expect(useSettingsStore.getState().maxWindows).toBe(8);
    setMaxWindows(Number.NaN);
    expect(useSettingsStore.getState().maxWindows).toBe(8);
  });

  it("resets preferences while preserving the boot flag", () => {
    const store = useSettingsStore.getState();
    store.setWallpaper("desert-dusk");
    store.setTheme("midnight");
    store.setBootCompleted(true);
    store.setMaxWindows(12);
    useSettingsStore.getState().resetPreferences();
    const state = useSettingsStore.getState();
    expect(state.wallpaper).toBe(DEFAULT_PREFERENCES.wallpaper);
    expect(state.theme).toBe("classic");
    expect(state.maxWindows).toBe(8);
    expect(state.bootCompleted).toBe(true);
  });

  it("persists only validated preference fields", () => {
    useSettingsStore.getState().setTheme("midnight");
    const raw = window.localStorage.getItem(STORAGE_KEY);
    expect(raw).not.toBeNull();
    const parsed: unknown = JSON.parse(raw ?? "{}");
    expect(parsed).toMatchObject({
      state: { theme: "midnight" },
      version: 1,
    });
    const envelope = parsed as { state: Record<string, unknown> };
    expect(envelope.state.hasHydrated).toBeUndefined();
    expect(envelope.state.setTheme).toBeUndefined();
    expect(preferencesSchema.safeParse(envelope.state).success).toBe(true);
  });

  it("rehydrates valid stored preferences and marks hydration", async () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        state: {
          wallpaper: "mountain-dawn",
          theme: "midnight",
          soundEnabled: false,
          motion: "reduced",
          largeText: true,
          highContrast: true,
          bootCompleted: true,
          locale: "en",
          maxWindows: 6,
        },
        version: 1,
      }),
    );
    await useSettingsStore.persist.rehydrate();
    const state = useSettingsStore.getState();
    expect(state.wallpaper).toBe("mountain-dawn");
    expect(state.theme).toBe("midnight");
    expect(state.soundEnabled).toBe(false);
    expect(state.maxWindows).toBe(6);
    expect(state.hasHydrated).toBe(true);
  });

  it("discards corrupt stored preferences safely", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    window.localStorage.setItem(STORAGE_KEY, "{not-json");
    await useSettingsStore.persist.rehydrate();
    expect(warn).toHaveBeenCalled();
    expect(useSettingsStore.getState().hasHydrated).toBe(true);
    expect(useSettingsStore.getState().theme).toBe(DEFAULT_PREFERENCES.theme);
    // The corrupt payload is gone; only valid defaults may be persisted again.
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw) as { state: unknown };
      expect(preferencesSchema.safeParse(parsed.state).success).toBe(true);
    }
  });
});
