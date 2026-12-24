"use client";

import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import { Clippy } from "@/components/clippy/Clippy";
import { SearchDialog } from "@/components/dialogs/SearchDialog";
import { ShutdownDialog } from "@/components/dialogs/ShutdownDialog";
import { NotificationHost } from "@/components/notifications/NotificationHost";
import { BootPlaceholder, BootScreen } from "@/components/shell/BootScreen";
import { LiveAnnouncer } from "@/components/shell/LiveAnnouncer";
import { ShutdownScreen } from "@/components/shell/ShutdownScreen";
import { StartMenu } from "@/components/taskbar/StartMenu";
import { Taskbar } from "@/components/taskbar/Taskbar";
import { DesktopSurface } from "@/components/desktop/DesktopSurface";
import { WindowLayer } from "@/os/window-manager/WindowLayer";
import { getWallpaper } from "@/config/wallpapers";
import { unlockEasterEgg } from "@/features/easter-eggs/unlock";
import { useKonamiCode } from "@/features/easter-eggs/useKonamiCode";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { getAppMeta } from "@/os/application-registry/metadata";
import {
  DesktopLauncherProvider,
  useDesktopLauncher,
} from "@/os/desktop/DesktopLauncherContext";
import { MobileOS } from "@/os/mobile/MobileOS";
import { useGlobalShortcuts, type GlobalShortcutActions } from "@/os/shortcuts/useGlobalShortcuts";
import { playSystemSound } from "@/os/sound/soundManager";
import { useWindowStore } from "@/os/window-manager/windowStore";
import { useDesktopStore } from "@/stores/desktopStore";
import { useSettingsStore } from "@/stores/settingsStore";

type OSPhase = "boot" | "desktop" | "shutdown";

interface MenuState {
  compact: boolean;
  startMenuOpen: boolean;
  searchOpen: boolean;
  shutdownDialogOpen: boolean;
}

const DESKTOP_MEDIA_QUERY = "(max-width: 767px)";
const subscribeToNothing = () => () => undefined;
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;
const CLICK_SHORTCUTS = new Set([
  "start-menu",
  "search",
  "next-window",
  "open-notepad",
  "open-terminal",
  "open-paint",
  "open-control-panel",
]);

/**
 * Root client boundary of the operating system. It waits for persisted stores
 * to hydrate, then decides between the boot sequence, the desktop shell and
 * the mobile shell. The server-rendered portfolio pages stay in the DOM
 * underneath as the SEO / no-JavaScript / print experience.
 */
export function OSShell() {
  // `useSyncExternalStore` yields false on the server and during hydration,
  // then true on the client without a synchronous state update in an effect.
  const mounted = useSyncExternalStore(subscribeToNothing, getClientSnapshot, getServerSnapshot);
  const settingsHydrated = useSettingsStore((state) => state.hasHydrated);
  const desktopHydrated = useDesktopStore((state) => state.hasHydrated);

  // Lock document scrolling once the interactive shell takes over, so only
  // window and panel scroll areas can scroll. The server-rendered fallback
  // stays scrollable when JavaScript is unavailable.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.osActive = "true";
    return () => {
      delete root.dataset.osActive;
    };
  }, []);

  if (!mounted || !settingsHydrated || !desktopHydrated) {
    return <BootPlaceholder />;
  }

  return (
    <DesktopLauncherProvider>
      <OSRuntime />
    </DesktopLauncherProvider>
  );
}

function OSRuntime() {
  const router = useRouter();
  const launcher = useDesktopLauncher();
  const compactViewport = useMediaQuery(DESKTOP_MEDIA_QUERY);
  const wallpaper = useSettingsStore((state) => state.wallpaper);
  const theme = useSettingsStore((state) => state.theme);
  const highContrast = useSettingsStore((state) => state.highContrast);
  const largeText = useSettingsStore((state) => state.largeText);
  const motion = useSettingsStore((state) => state.motion);

  const [phase, setPhase] = useState<OSPhase>(() =>
    useSettingsStore.getState().bootCompleted ? "desktop" : "boot",
  );
  const [bootKey, setBootKey] = useState(0);
  const [menuState, setMenuState] = useState<MenuState>({
    compact: compactViewport,
    startMenuOpen: false,
    searchOpen: false,
    shutdownDialogOpen: false,
  });
  // Transient menus belong to one viewport mode. If the viewport switches
  // between desktop and mobile, they read as closed without an effect.
  const menus: MenuState =
    menuState.compact === compactViewport
      ? menuState
      : {
          compact: compactViewport,
          startMenuOpen: false,
          searchOpen: false,
          shutdownDialogOpen: false,
        };
  const startMenuOpen = menus.startMenuOpen;
  const searchOpen = menus.searchOpen;
  const shutdownDialogOpen = menus.shutdownDialogOpen;

  const updateMenus = useCallback(
    (patch: Partial<Pick<MenuState, "startMenuOpen" | "searchOpen" | "shutdownDialogOpen">>) => {
      setMenuState((current) => {
        const base: MenuState =
          current.compact === compactViewport
            ? current
            : {
                compact: compactViewport,
                startMenuOpen: false,
                searchOpen: false,
                shutdownDialogOpen: false,
              };
        return { ...base, ...patch };
      });
    },
    [compactViewport],
  );

  const wallpaperStyle = useMemo<CSSProperties>(() => {
    const definition = getWallpaper(wallpaper);
    return {
      backgroundImage: `url("${definition.src}")`,
      backgroundColor: definition.fallback,
    };
  }, [wallpaper]);

  // Apply appearance preferences to the document root so CSS tokens, custom
  // scrollbars and portalled dialogs all follow the selected theme.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.highContrast = String(highContrast);
    root.dataset.largeText = String(largeText);
    root.dataset.motion = motion;
  }, [theme, highContrast, largeText, motion]);

  // Keep the server-rendered fallback out of the accessibility tree and tab
  // order while the OS shell covers it. It remains the print stylesheet target.
  useEffect(() => {
    const fallback = document.getElementById("seo-fallback");
    if (!fallback) return;
    fallback.setAttribute("inert", "");
    fallback.setAttribute("aria-hidden", "true");
    return () => {
      fallback.removeAttribute("inert");
      fallback.removeAttribute("aria-hidden");
    };
  }, []);

  const closeTransientUi = useCallback(() => {
    updateMenus({ startMenuOpen: false, searchOpen: false, shutdownDialogOpen: false });
  }, [updateMenus]);

  const handleShutdown = useCallback(() => {
    closeTransientUi();
    useWindowStore.getState().resetWindows();
    playSystemSound("shutdown");
    setPhase("shutdown");
    router.replace("/", { scroll: false });
  }, [closeTransientUi, router]);

  const handleRestart = useCallback(() => {
    closeTransientUi();
    useWindowStore.getState().resetWindows();
    router.replace("/", { scroll: false });
    setBootKey((current) => current + 1);
    setPhase("boot");
  }, [closeTransientUi, router]);

  const handlePowerOn = useCallback(() => {
    setPhase("desktop");
    playSystemSound("startup");
  }, []);

  const handleBootComplete = useCallback(() => {
    const settings = useSettingsStore.getState();
    if (!settings.bootCompleted) settings.setBootCompleted(true);
    setPhase("desktop");
    playSystemSound("startup");
  }, []);

  const openSearch = useCallback(() => {
    if (compactViewport) return;
    updateMenus({ startMenuOpen: false, searchOpen: true });
  }, [compactViewport, updateMenus]);

  const handleToggleStart = useCallback(() => {
    updateMenus({ searchOpen: false, startMenuOpen: !startMenuOpen });
  }, [startMenuOpen, updateMenus]);

  const shortcutActions = useMemo<GlobalShortcutActions>(
    () => ({
      openHelp: () => {
        if (compactViewport) router.push("/help");
        else launcher.openApp("help", "/help");
      },
      toggleStartMenu: () => {
        if (!compactViewport) handleToggleStart();
      },
      openSearch: () => {
        if (!compactViewport) openSearch();
      },
      cycleWindows: (reverse) => {
        if (!compactViewport) launcher.cycleWindows(reverse);
      },
      closeActiveWindow: () => {
        if (compactViewport) return;
        const activeId = useWindowStore.getState().activeId;
        if (activeId) launcher.closeWindow(activeId);
      },
      resetActiveWindow: () => {
        if (compactViewport) return;
        const activeId = useWindowStore.getState().activeId;
        if (activeId) launcher.resetWindow(activeId);
      },
      openApp: (appId) => {
        const meta = getAppMeta(appId);
        if (compactViewport) router.push(meta.defaultRoute);
        else launcher.openApp(appId, meta.defaultRoute);
      },
      onHandled: (shortcutId) => {
        if (CLICK_SHORTCUTS.has(shortcutId)) playSystemSound("click");
      },
    }),
    [compactViewport, handleToggleStart, launcher, openSearch, router],
  );

  useGlobalShortcuts(shortcutActions);
  useKonamiCode(
    useCallback(() => {
      unlockEasterEgg("konami");
    }, []),
  );

  if (phase === "boot") {
    return <BootScreen key={bootKey} onComplete={handleBootComplete} />;
  }

  if (phase === "shutdown") {
    return <ShutdownScreen onRestart={handleRestart} onPowerOn={handlePowerOn} />;
  }

  return (
    <>
      {compactViewport ? (
        <MobileOS wallpaperStyle={wallpaperStyle} />
      ) : (
        <div className="desktop-root" style={wallpaperStyle} data-os-mode="desktop">
          <DesktopSurface />
          <WindowLayer />
          <Taskbar startOpen={startMenuOpen} onToggleStart={handleToggleStart} />
          {startMenuOpen ? (
            <StartMenu
              onClose={() => updateMenus({ startMenuOpen: false })}
              onOpenSearch={openSearch}
              onRequestShutdown={() => {
                updateMenus({ startMenuOpen: false, shutdownDialogOpen: true });
              }}
            />
          ) : null}
          <Clippy variant="desktop" />
          <NotificationHost />
          <LiveAnnouncer />
        </div>
      )}
      {compactViewport ? (
        <>
          <Clippy variant="mobile" />
          <NotificationHost />
          <LiveAnnouncer />
        </>
      ) : null}
      <SearchDialog
        key={searchOpen ? "search-open" : "search-closed"}
        open={!compactViewport && searchOpen}
        onClose={() => updateMenus({ searchOpen: false })}
      />
      <ShutdownDialog
        open={shutdownDialogOpen}
        onCancel={() => updateMenus({ shutdownDialogOpen: false })}
        onShutdown={handleShutdown}
        onRestart={handleRestart}
      />
    </>
  );
}
