"use client";

import {
  Accessibility,
  AppWindow,
  Bell,
  Check,
  Info,
  Languages,
  Monitor,
  RotateCcw,
  Settings2,
  Volume2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { RetroDialog } from "@/components/dialogs/RetroDialog";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { RetroButton, RetroSelect } from "@/components/ui/RetroControls";
import { wallpapers } from "@/config/wallpapers";
import { clippyMessages } from "@/content/clippy/messages";
import { CLIPPY_FREQUENCIES, type ClippyFrequency } from "@/features/clippy/engine";
import { useAppRuntime } from "@/os/runtime/AppRuntimeContext";
import { useAppReset } from "@/os/runtime/useAppReset";
import { playSystemSound } from "@/os/sound/soundManager";
import { useWindowStore } from "@/os/window-manager/windowStore";
import { useClippyStore } from "@/stores/clippyStore";
import { useDesktopStore } from "@/stores/desktopStore";
import { notify } from "@/stores/notificationStore";
import {
  useSettingsStore,
  type MotionPreference,
  type ThemeId,
} from "@/stores/settingsStore";

interface SectionDefinition {
  id: string;
  label: string;
  description: string;
  icon: typeof Monitor;
}

const SECTIONS = [
  { id: "display", label: "Display", description: "Wallpaper and theme", icon: Monitor },
  { id: "sound", label: "Sound", description: "System sounds", icon: Volume2 },
  { id: "clippy", label: "Clippy", description: "Assistant behaviour", icon: Bell },
  { id: "windows", label: "Windows", description: "Window limit", icon: AppWindow },
  {
    id: "accessibility",
    label: "Accessibility",
    description: "Motion, contrast, text",
    icon: Accessibility,
  },
  { id: "language", label: "Language", description: "Interface language", icon: Languages },
  { id: "system", label: "System", description: "Reset and storage", icon: Info },
] as const satisfies readonly SectionDefinition[];

type SectionId = (typeof SECTIONS)[number]["id"];

function isSectionId(value: string): value is SectionId {
  return SECTIONS.some((section) => section.id === value);
}

const CLIPPY_FREQUENCY_LABELS: Record<ClippyFrequency, string> = {
  rare: "Rare — every 22 seconds of context",
  normal: "Normal — every 12 seconds of context",
  chatty: "Chatty — every 6.5 seconds of context",
};

const MOTION_OPTIONS: Array<{ value: MotionPreference; label: string; description: string }> = [
  {
    value: "system",
    label: "Follow my device",
    description: "Use the operating system's reduced-motion preference.",
  },
  {
    value: "full",
    label: "Full animations",
    description: "Always allow window, dialog and Clippy animations.",
  },
  {
    value: "reduced",
    label: "Reduce motion",
    description: "Minimise animations and transitions regardless of device settings.",
  },
];

function SettingRow({
  title,
  description,
  children,
  htmlFor,
}: {
  title: string;
  description: string;
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-t border-win-shadow py-3 first:border-t-0 first:pt-0 last:pb-0">
      <div className="min-w-0 flex-1 basis-56">
        {htmlFor ? (
          <label htmlFor={htmlFor} className="block text-sm font-bold">
            {title}
          </label>
        ) : (
          <p className="text-sm font-bold">{title}</p>
        )}
        <p className="mt-0.5 text-xs leading-relaxed text-win-muted">{description}</p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

function ToggleButton({
  pressed,
  onClick,
  label,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  label: string;
  children: ReactNode;
}) {
  return (
    <RetroButton
      aria-pressed={pressed}
      aria-label={label}
      onClick={onClick}
      data-active={pressed}
    >
      {children}
    </RetroButton>
  );
}

function SectionCard({
  section,
  sectionRef,
  highlighted,
  children,
}: {
  section: SectionDefinition;
  sectionRef: (node: HTMLElement | null) => void;
  highlighted: boolean;
  children: ReactNode;
}) {
  const Icon = section.icon;
  const headingId = `control-panel-${section.id}-heading`;
  return (
    <section
      id={`control-panel-${section.id}`}
      ref={sectionRef}
      aria-labelledby={headingId}
      className="app-card scroll-mt-3"
      style={highlighted ? { outline: "2px solid var(--focus-ring)", outlineOffset: 2 } : undefined}
    >
      <div className="mb-3 flex items-center gap-2.5">
        <span className="retro-icon-btn" aria-hidden="true">
          <Icon size={16} />
        </span>
        <div>
          <h2 id={headingId} className="font-pixel text-sm">
            {section.label.toUpperCase()}
          </h2>
          <p className="text-xs text-win-muted">{section.description}</p>
        </div>
      </div>
      <div>{children}</div>
    </section>
  );
}

function getHashSection(route: string): SectionId | null {
  const hash = route.split("#")[1];
  if (!hash || !isSectionId(hash)) return null;
  return hash;
}

function sectionDefinition(id: SectionId): (typeof SECTIONS)[number] {
  const found = SECTIONS.find((section) => section.id === id);
  if (!found) throw new Error(`Unknown Control Panel section: ${id}`);
  return found;
}

/**
 * Control Panel: every option here updates real, validated, persisted OS state.
 * Nothing is decorative. Language honestly reports that Persian/RTL is not yet
 * available rather than showing a non-functional selector.
 */
export default function ControlPanelApp() {
  const runtime = useAppRuntime();
  const wallpaper = useSettingsStore((state) => state.wallpaper);
  const theme = useSettingsStore((state) => state.theme);
  const soundEnabled = useSettingsStore((state) => state.soundEnabled);
  const motion = useSettingsStore((state) => state.motion);
  const largeText = useSettingsStore((state) => state.largeText);
  const highContrast = useSettingsStore((state) => state.highContrast);
  const maxWindows = useSettingsStore((state) => state.maxWindows);
  const setWallpaper = useSettingsStore((state) => state.setWallpaper);
  const setTheme = useSettingsStore((state) => state.setTheme);
  const setSoundEnabled = useSettingsStore((state) => state.setSoundEnabled);
  const setMotion = useSettingsStore((state) => state.setMotion);
  const setLargeText = useSettingsStore((state) => state.setLargeText);
  const setHighContrast = useSettingsStore((state) => state.setHighContrast);
  const setMaxWindows = useSettingsStore((state) => state.setMaxWindows);
  const resetPreferences = useSettingsStore((state) => state.resetPreferences);

  const clippyEnabled = useClippyStore((state) => state.enabled);
  const clippyFrequency = useClippyStore((state) => state.frequency);
  const setClippyEnabled = useClippyStore((state) => state.setEnabled);
  const setClippyFrequency = useClippyStore((state) => state.setFrequency);
  const showClippyMessage = useClippyStore((state) => state.showMessage);

  const openWindowCount = useWindowStore((state) => state.stack.length);
  const unlockedEggs = useDesktopStore((state) => state.unlockedEggs.length);

  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const sectionRefs = useRef<Partial<Record<SectionId, HTMLElement | null>>>({});
  // The hash in the window's current URL is the single source of truth for
  // the highlighted category, so deep links and clicks cannot drift apart.
  const activeSection: SectionId = getHashSection(runtime.currentPath) ?? "display";

  const goToSection = useCallback(
    (id: SectionId, updateUrl: boolean) => {
      const target = sectionRefs.current[id];
      if (target) {
        target.scrollIntoView({ block: "start", behavior: "auto" });
      }
      if (updateUrl) {
        const nextPath = `${runtime.currentPath.split("#")[0] ?? "/control-panel"}#${id}`;
        runtime.navigate(nextPath, { replace: true });
      }
    },
    [runtime],
  );

  // Deep links such as /control-panel#accessibility scroll to the right section.
  useEffect(() => {
    const hashSection = getHashSection(runtime.currentPath);
    if (!hashSection) return;
    const target = sectionRefs.current[hashSection];
    if (target) target.scrollIntoView({ block: "start", behavior: "auto" });
  }, [runtime.currentPath]);

  const handleReset = useCallback(() => {
    setResetDialogOpen(false);
    const settings = useSettingsStore.getState();
    const bootCompleted = settings.bootCompleted;
    resetPreferences();
    // resetPreferences intentionally keeps the boot flag; restore manually in
    // case a future change resets it, so the OS does not replay the boot screen.
    if (useSettingsStore.getState().bootCompleted !== bootCompleted) {
      useSettingsStore.getState().setBootCompleted(bootCompleted);
    }
    useClippyStore.getState().resetClippy();
    runtime.reset();
    playSystemSound("notify");
    notify({
      title: "Preferences reset",
      message: "Display, sound, Clippy and accessibility settings are back to their defaults.",
      tone: "success",
    });
  }, [resetPreferences, runtime]);

  useAppReset(
    "control-panel",
    useCallback(() => {
      setResetDialogOpen(false);
      goToSection("display", true);
    }, [goToSection]),
  );

  const previewClippy = () => {
    const message =
      clippyMessages.find((entry) => entry.trigger === "click" && entry.context === "any") ??
      clippyMessages[0];
    if (!message) return;
    if (!clippyEnabled) {
      setClippyEnabled(true);
      notify({
        title: "Clippy enabled",
        message: "Clippy was turned off, so it has been switched back on to show the preview.",
        tone: "info",
      });
    }
    showClippyMessage(message);
  };

  return (
    <div className="app-page flex h-full min-h-0 flex-col">
      <header className="app-header flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div>
          <p className="app-header__eyebrow">Control Panel</p>
          <h1 className="app-header__title">System settings</h1>
        </div>
        <RetroButton compact onClick={() => setResetDialogOpen(true)}>
          <RotateCcw size={13} aria-hidden="true" />
          Reset defaults
        </RetroButton>
      </header>

      <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
        <nav
          aria-label="Control Panel sections"
          className="shrink-0 border-b border-win-shadow p-2 shadow-[0_1px_0_var(--win-highlight)] sm:w-48 sm:overflow-y-auto sm:border-b-0 sm:border-e sm:shadow-[1px_0_0_var(--win-highlight)]"
        >
          <p className="hidden px-1 pb-2 font-pixel text-[10px] text-win-muted sm:block">
            CATEGORIES
          </p>
          <div className="flex gap-1 overflow-x-auto sm:flex-col sm:overflow-visible">
            {SECTIONS.map((section) => {
              const Icon = section.icon;
              const isActive = activeSection === section.id;
              return (
                <button
                  key={section.id}
                  type="button"
                  aria-current={isActive ? "true" : undefined}
                  onClick={() => goToSection(section.id, true)}
                  className={`flex min-w-[132px] items-center gap-2 px-2.5 py-2 text-start text-xs sm:w-full ${
                    isActive ? "bg-win-accent text-win-accent-text" : "hover:bg-win-light"
                  }`}
                >
                  <Icon size={15} className="shrink-0" aria-hidden="true" />
                  <span className="font-bold leading-snug">{section.label}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-3 hidden border-t border-win-shadow px-1 pt-3 text-[11px] leading-relaxed text-win-muted sm:block">
            Changes are saved immediately in this browser.
          </div>
        </nav>

        <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
          <div className="space-y-4">
            <SectionCard
              section={sectionDefinition("display")}
              sectionRef={(node) => {
                sectionRefs.current.display = node;
              }}
              highlighted={activeSection === "display"}
            >
              <p className="mb-2 text-xs font-bold">Wallpaper</p>
              <div
                role="group"
                aria-label="Desktop wallpaper"
                className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
              >
                {wallpapers.map((entry) => {
                  const selected = wallpaper === entry.id;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      aria-pressed={selected}
                      title={entry.description}
                      onClick={() => {
                        setWallpaper(entry.id);
                        playSystemSound("click");
                      }}
                      className={`group overflow-hidden p-1 text-start ${
                        selected ? "bg-win-accent text-win-accent-text" : "hover:bg-win-light"
                      }`}
                      style={selected ? undefined : { boxShadow: "var(--bevel-raised)" }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- tiny local SVG preview; next/image adds no value here */}
                      <img
                        src={entry.src}
                        alt=""
                        width={160}
                        height={100}
                        className="pixelated aspect-[16/10] w-full"
                        style={{ backgroundColor: entry.fallback }}
                        draggable={false}
                      />
                      <span className="mt-1.5 flex items-center gap-1 text-[11px] font-bold leading-tight">
                        {selected ? <Check size={12} aria-hidden="true" /> : null}
                        {entry.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 border-t border-win-shadow pt-3">
                <p className="mb-2 text-xs font-bold">Theme</p>
                <div role="group" aria-label="Interface theme" className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: "classic", name: "Classic 98", swatch: "#008080" },
                      { id: "midnight", name: "Midnight", swatch: "#1e293b" },
                    ] as Array<{ id: ThemeId; name: string; swatch: string }>
                  ).map((option) => {
                    const selected = theme === option.id;
                    return (
                      <RetroButton
                        key={option.id}
                        aria-pressed={selected}
                        data-active={selected}
                        onClick={() => {
                          setTheme(option.id);
                          playSystemSound("click");
                        }}
                      >
                        <span
                          aria-hidden="true"
                          className="inline-block h-3 w-3"
                          style={{ background: option.swatch, boxShadow: "var(--bevel-thin-sunken)" }}
                        />
                        {option.name}
                        {selected ? <Check size={13} aria-hidden="true" /> : null}
                      </RetroButton>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs text-win-muted">
                  Classic uses the original grey bevels and teal title bars. Midnight switches the
                  whole OS (including dialogs and games) to a darker palette.
                </p>
              </div>
            </SectionCard>

            <SectionCard
              section={sectionDefinition("sound")}
              sectionRef={(node) => {
                sectionRefs.current.sound = node;
              }}
              highlighted={activeSection === "sound"}
            >
              <SettingRow
                title="System sounds"
                description="Short synthesized chimes for opening windows, notifications and secrets. No audio files are downloaded."
              >
                <ToggleButton
                  pressed={soundEnabled}
                  label={soundEnabled ? "Turn system sounds off" : "Turn system sounds on"}
                  onClick={() => setSoundEnabled(!soundEnabled)}
                >
                  {soundEnabled ? "On" : "Off"}
                </ToggleButton>
                <RetroButton
                  compact
                  disabled={!soundEnabled}
                  onClick={() => playSystemSound("startup")}
                >
                  Test sound
                </RetroButton>
              </SettingRow>
            </SectionCard>

            <SectionCard
              section={sectionDefinition("clippy")}
              sectionRef={(node) => {
                sectionRefs.current.clippy = node;
              }}
              highlighted={activeSection === "clippy"}
            >
              <SettingRow
                title="Clippy assistant"
                description="A paperclip with opinions. It shows contextual tips, never blocks the screen, and hides its bubble automatically."
              >
                <ToggleButton
                  pressed={clippyEnabled}
                  label={clippyEnabled ? "Turn Clippy off" : "Turn Clippy on"}
                  onClick={() => setClippyEnabled(!clippyEnabled)}
                >
                  {clippyEnabled ? "On" : "Off"}
                </ToggleButton>
                <RetroButton compact onClick={previewClippy}>
                  Show a tip
                </RetroButton>
              </SettingRow>
              <SettingRow
                title="How often Clippy speaks up"
                description="Automatic tips wait for the selected delay after the active application changes. Clicking Clippy always shows a tip."
                htmlFor="clippy-frequency"
              >
                <RetroSelect
                  id="clippy-frequency"
                  value={clippyFrequency}
                  disabled={!clippyEnabled}
                  onChange={(event) => {
                    const value = event.target.value;
                    if (value === "rare" || value === "normal" || value === "chatty") {
                      setClippyFrequency(value);
                    }
                  }}
                >
                  {(Object.keys(CLIPPY_FREQUENCIES) as ClippyFrequency[]).map((frequency) => (
                    <option key={frequency} value={frequency}>
                      {CLIPPY_FREQUENCY_LABELS[frequency]}
                    </option>
                  ))}
                </RetroSelect>
              </SettingRow>
            </SectionCard>

            <SectionCard
              section={sectionDefinition("windows")}
              sectionRef={(node) => {
                sectionRefs.current.windows = node;
              }}
              highlighted={activeSection === "windows"}
            >
              <SettingRow
                title="Maximum open windows"
                description={`Between 3 and 12 windows. ${openWindowCount} window${openWindowCount === 1 ? " is" : "s are"} currently open. Opening another window beyond the limit asks you to close one first.`}
                htmlFor="max-windows"
              >
                <div className="flex items-center gap-2">
                  <input
                    id="max-windows"
                    type="range"
                    min={3}
                    max={12}
                    step={1}
                    value={maxWindows}
                    aria-valuetext={`${maxWindows} windows`}
                    onChange={(event) => setMaxWindows(Number(event.target.value))}
                    className="w-36"
                  />
                  <output
                    htmlFor="max-windows"
                    className="retro-badge min-w-[2.2rem] justify-center text-sm"
                  >
                    {maxWindows}
                  </output>
                </div>
              </SettingRow>
              {openWindowCount > maxWindows ? (
                <p className="mt-3 border border-dashed border-win-shadow p-2 text-xs leading-relaxed text-win-muted">
                  You currently have more windows open than the new limit. They stay open; the
                  limit only applies when opening another window.
                </p>
              ) : null}
            </SectionCard>

            <SectionCard
              section={sectionDefinition("accessibility")}
              sectionRef={(node) => {
                sectionRefs.current.accessibility = node;
              }}
              highlighted={activeSection === "accessibility"}
            >
              <SettingRow
                title="High contrast"
                description="Stronger borders, darker text and a vivid focus ring for better legibility."
              >
                <ToggleButton
                  pressed={highContrast}
                  label={highContrast ? "Turn high contrast off" : "Turn high contrast on"}
                  onClick={() => setHighContrast(!highContrast)}
                >
                  {highContrast ? "On" : "Off"}
                </ToggleButton>
              </SettingRow>
              <SettingRow
                title="Larger text"
                description="Increases the base font size across the OS and all portfolio applications."
              >
                <ToggleButton
                  pressed={largeText}
                  label={largeText ? "Use normal text size" : "Use larger text"}
                  onClick={() => setLargeText(!largeText)}
                >
                  {largeText ? "On" : "Off"}
                </ToggleButton>
              </SettingRow>
              <div className="border-t border-win-shadow pt-3">
                <p className="text-sm font-bold">Motion</p>
                <p className="mb-2 mt-0.5 text-xs leading-relaxed text-win-muted">
                  Controls window, dialog, notification and Clippy animations.
                </p>
                <div
                  role="radiogroup"
                  aria-label="Motion preference"
                  className="grid gap-1.5 sm:grid-cols-3"
                >
                  {MOTION_OPTIONS.map((option) => {
                    const checked = motion === option.value;
                    return (
                      <label
                        key={option.value}
                        className={`flex cursor-pointer items-start gap-2 p-2 text-xs ${
                          checked ? "bg-win-accent text-win-accent-text" : "hover:bg-win-light"
                        }`}
                        style={checked ? undefined : { boxShadow: "var(--bevel-raised)" }}
                      >
                        <input
                          type="radio"
                          name="motion-preference"
                          value={option.value}
                          checked={checked}
                          onChange={() => setMotion(option.value)}
                          className="mt-0.5"
                        />
                        <span>
                          <span className="block font-bold">{option.label}</span>
                          <span className="mt-0.5 block leading-snug opacity-85">
                            {option.description}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </SectionCard>

            <SectionCard
              section={sectionDefinition("language")}
              sectionRef={(node) => {
                sectionRefs.current.language = node;
              }}
              highlighted={activeSection === "language"}
            >
              <div className="flex items-start gap-3">
                <PixelIcon name="help" size={28} />
                <div className="space-y-2 text-sm">
                  <p>
                    <strong>English</strong> is the active interface language of Mohsen OS 98.
                  </p>
                  <div className="border border-dashed border-win-shadow bg-win-field p-2.5 text-xs leading-relaxed">
                    <p className="mb-1 flex items-center gap-2 font-bold">
                      <span className="retro-badge retro-badge--warning">Planned</span>
                      فارسی (Persian) with RTL layout
                    </p>
                    <p className="text-win-muted">
                      The codebase stores text in content modules and sets direction per
                      component, so a Persian translation can be added later. A full Persian
                      translation and RTL layout have <strong>not</strong> been implemented yet, so
                      no language switch is shown here. My Persian name (
                      <span lang="fa" dir="rtl" className="font-persian">
                        محسن اصلانی
                      </span>
                      ) is displayed in About Me.
                    </p>
                  </div>
                </div>
              </div>
            </SectionCard>

            <SectionCard
              section={sectionDefinition("system")}
              sectionRef={(node) => {
                sectionRefs.current.system = node;
              }}
              highlighted={activeSection === "system"}
            >
              <dl className="grid gap-x-4 gap-y-1.5 text-xs sm:grid-cols-[150px_minmax(0,1fr)]">
                <dt className="font-bold">Operating system</dt>
                <dd>Mohsen OS 98 — Windows 98-inspired portfolio desktop</dd>
                <dt className="font-bold">Owner</dt>
                <dd>Mohsen Aslani, Front-End Developer</dd>
                <dt className="font-bold">Applications registered</dt>
                <dd>16, including games and hidden surprises you may unlock</dd>
                <dt className="font-bold">Secrets discovered</dt>
                <dd>{unlockedEggs} of 4 easter eggs</dd>
                <dt className="font-bold">Saved in this browser</dt>
                <dd>
                  Preferences, desktop icon layout, Clippy state, saved Notepad notes (up to 3) and
                  game best scores. No account, analytics or personal data is collected.
                </dd>
              </dl>
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-win-shadow pt-3">
                <RetroButton tone="danger" onClick={() => setResetDialogOpen(true)}>
                  <RotateCcw size={14} aria-hidden="true" />
                  Reset all preferences
                </RetroButton>
                <span className="flex items-center gap-1.5 text-xs text-win-muted">
                  <Settings2 size={13} aria-hidden="true" />
                  Desktop icon positions, Notepad and best times are kept.
                </span>
              </div>
            </SectionCard>
          </div>
        </div>
      </div>

      <RetroDialog
        open={resetDialogOpen}
        title="Reset all preferences?"
        onClose={() => setResetDialogOpen(false)}
        width={420}
        icon={<RotateCcw size={14} aria-hidden="true" />}
        footer={
          <>
            <RetroButton onClick={() => setResetDialogOpen(false)} data-autofocus>
              Cancel
            </RetroButton>
            <RetroButton tone="danger" onClick={handleReset}>
              Reset preferences
            </RetroButton>
          </>
        }
      >
        <p className="text-sm leading-relaxed">
          This restores the default wallpaper, theme, sound, Clippy and accessibility settings. Your
          Notepad note, desktop icon positions, unlocked secrets and game scores are not affected.
        </p>
      </RetroDialog>
    </div>
  );
}
