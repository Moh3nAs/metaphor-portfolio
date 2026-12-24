"use client";

import { ArrowLeft, HelpCircle, Home, LayoutGrid, Mail, RotateCw, X } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { AppErrorBoundary } from "@/components/errors/AppErrorBoundary";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { useClock } from "@/hooks/useClock";
import { profile } from "@/content/profile";
import { getAppMeta, getAppMetaByPath, getPathname, normalizeRoute } from "@/os/application-registry/metadata";
import { appComponents } from "@/os/application-registry/registry";
import { AppRuntimeProvider, type AppRuntime } from "@/os/runtime/AppRuntimeContext";
import { MobileDesktopTip } from "@/os/mobile/MobileDesktopTip";
import type { AppId } from "@/types/app";

const HOME_APPS: AppId[] = [
  "about",
  "experience",
  "projects",
  "skills",
  "resume",
  "contact",
  "notepad",
  "paint",
  "terminal",
  "minesweeper",
  "snake",
  "help",
];

const LAUNCHER_APPS: AppId[] = [
  "about",
  "experience",
  "projects",
  "skills",
  "resume",
  "contact",
  "my-computer",
  "notepad",
  "paint",
  "terminal",
  "minesweeper",
  "snake",
  "control-panel",
  "help",
];

function readBrowserRoute(): string {
  if (typeof window === "undefined") return "/";
  return normalizeRoute(`${window.location.pathname}${window.location.search}${window.location.hash}`);
}

export interface MobileOSProps {
  wallpaperStyle: CSSProperties;
}

/**
 * Mobile-specific OS shell. Small screens get a home screen with the
 * professional summary, a dock, a full launcher and full-screen applications
 * instead of draggable desktop windows. Navigation still uses real URLs so
 * refresh, deep links and browser back/forward all work.
 */
export function MobileOS({ wallpaperStyle }: MobileOSProps) {
  const router = useRouter();
  const [route, setRoute] = useState<string>(() => readBrowserRoute());
  const [launcherOpen, setLauncherOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const launcherRef = useRef<HTMLDivElement>(null);
  const now = useClock();

  const timeLabel = now
    ? now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false })
    : "--:--";

  // Keep local route state aligned with the real browser URL on back/forward
  // and hash history entries.
  useEffect(() => {
    const sync = () => {
      setRoute(readBrowserRoute());
      setLauncherOpen(false);
    };
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, []);

  // Move focus into the launcher when it opens and close it with Escape.
  useEffect(() => {
    if (!launcherOpen) return;
    const launcher = launcherRef.current;
    launcher?.querySelector<HTMLButtonElement>("button")?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setLauncherOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [launcherOpen]);

  const navigate = useCallback(
    (path: string, options?: { replace?: boolean }) => {
      const normalized = normalizeRoute(path);
      setLauncherOpen(false);
      setRoute(normalized);
      if (options?.replace) router.replace(normalized, { scroll: false });
      else router.push(normalized, { scroll: false });
    },
    [router],
  );

  const match = route === "/" ? null : getAppMetaByPath(route);
  const activeMeta = match ? getAppMeta(match.appId) : null;
  const isSubroute =
    match !== null && activeMeta !== null && getPathname(route) !== activeMeta.defaultRoute;

  const runtime: AppRuntime = {
    mode: "mobile",
    windowId: null,
    currentPath: route,
    navigate,
    openApp: (appId, path) => navigate(path ?? getAppMeta(appId).defaultRoute),
    goBack: () => {
      if (activeMeta && isSubroute) navigate(activeMeta.defaultRoute);
      else navigate("/");
    },
    goForward: () => router.forward(),
    refresh: () => setRefreshKey((current) => current + 1),
    reset: () => setRefreshKey((current) => current + 1),
  };

  const AppComponent = match ? appComponents[match.appId] : null;

  return (
    <div className="mobile-os" style={wallpaperStyle} data-os-mode="mobile">
      <header className="mobile-statusbar">
        <span className="flex items-center gap-2">
          <span className="flex gap-0.5" aria-hidden="true">
            <span className="h-2 w-1 bg-current" />
            <span className="h-2.5 w-1 bg-current" />
            <span className="h-3 w-1 bg-current" />
          </span>
          Mohsen OS 98
        </span>
        <span>{timeLabel}</span>
      </header>

      <MobileDesktopTip />

      {activeMeta && AppComponent ? (
        <section className="mobile-app-view" aria-label={`${activeMeta.name} application`}>
          <div className="mobile-app-view__header">
            <button
              type="button"
              className="mobile-app-view__icon-btn"
              aria-label="Go to home screen"
              onClick={() => navigate("/")}
            >
              <Home size={18} aria-hidden="true" />
            </button>
            {isSubroute ? (
              <button
                type="button"
                className="mobile-app-view__icon-btn"
                aria-label={`Back to ${activeMeta.name}`}
                onClick={() => navigate(activeMeta.defaultRoute)}
              >
                <ArrowLeft size={18} aria-hidden="true" />
              </button>
            ) : null}
            <span className="mobile-app-view__title">{activeMeta.name}</span>
            <button
              type="button"
              className="mobile-app-view__icon-btn"
              aria-label={`Reload ${activeMeta.name}`}
              onClick={() => setRefreshKey((current) => current + 1)}
            >
              <RotateCw size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="mobile-app-view__icon-btn"
              aria-label="Open all apps"
              aria-haspopup="dialog"
              aria-expanded={launcherOpen}
              onClick={() => setLauncherOpen(true)}
            >
              <LayoutGrid size={17} aria-hidden="true" />
            </button>
          </div>
          <div className="mobile-app-view__content">
            <AppRuntimeProvider runtime={runtime}>
              <AppErrorBoundary
                key={`${route}:${refreshKey}`}
                appName={activeMeta.name}
                onRetry={() => setRefreshKey((current) => current + 1)}
              >
                <AppComponent />
              </AppErrorBoundary>
            </AppRuntimeProvider>
          </div>
        </section>
      ) : route !== "/" ? (
        <section className="mobile-app-view" aria-label="Page not found">
          <div className="mobile-app-view__header">
            <button
              type="button"
              className="mobile-app-view__icon-btn"
              aria-label="Go to home screen"
              onClick={() => navigate("/")}
            >
              <Home size={18} aria-hidden="true" />
            </button>
            <h1 className="mobile-app-view__title">Page not found</h1>
          </div>
          <div className="mobile-app-view__content">
            <div className="app-page flex min-h-full flex-col items-center justify-center gap-4 p-6 text-center">
              <PixelIcon name="search" size={56} />
              <h2 className="font-pixel text-base">Mohsen OS could not find that page</h2>
              <p className="max-w-sm text-sm text-win-muted">
                <span className="break-all font-mono">{route}</span> is not an app on this device.
                Head back to the home screen or browse all apps.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <button type="button" className="retro-btn" onClick={() => navigate("/")}>
                  <Home size={14} aria-hidden="true" />
                  Home
                </button>
                <button
                  type="button"
                  className="retro-btn"
                  onClick={() => setLauncherOpen(true)}
                >
                  <LayoutGrid size={14} aria-hidden="true" />
                  All apps
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <main className="mobile-home">
          <section className="mobile-home__panel" aria-labelledby="mobile-welcome-title">
            <p className="app-header__eyebrow text-white/80">MOHSEN OS 98 · MOBILE EDITION</p>
            <h1 id="mobile-welcome-title" className="mt-1 font-pixel text-xl leading-tight">
              {profile.name}
            </h1>
            <p className="mt-1 text-sm font-bold text-[#ffd75e]">{profile.role}</p>
            <p className="mt-2 text-sm leading-relaxed text-white/90">{profile.shortBio}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="retro-btn" onClick={() => navigate("/resume")}>
                <PixelIcon name="resume" size={16} />
                View resume
              </button>
              <button type="button" className="retro-btn" onClick={() => navigate("/contact")}>
                <PixelIcon name="contact" size={16} />
                Contact
              </button>
            </div>
          </section>

          <h2 className="mt-5 font-pixel text-xs tracking-wider text-white/90">APPLICATIONS</h2>
          <nav className="mobile-widget" aria-label="Applications">
            {HOME_APPS.map((appId) => {
              const meta = getAppMeta(appId);
              return (
                <button
                  key={appId}
                  type="button"
                  className="mobile-app-icon"
                  onClick={() => navigate(meta.defaultRoute)}
                >
                  <PixelIcon name={meta.icon} size={46} />
                  <span>{meta.shortName}</span>
                </button>
              );
            })}
          </nav>
        </main>
      )}

      {launcherOpen ? (
        <div
          ref={launcherRef}
          className="mobile-launcher"
          role="dialog"
          aria-modal="true"
          aria-label="All applications"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-pixel text-sm">ALL APPS</h2>
            <button
              type="button"
              className="retro-btn retro-btn--compact"
              onClick={() => setLauncherOpen(false)}
            >
              <X size={13} aria-hidden="true" />
              Close
            </button>
          </div>
          <p className="mt-2 text-xs text-white/75">
            Every application in Mohsen OS 98, full-screen and touch-friendly.
          </p>
          <ul className="mobile-launcher__grid" aria-label="Every application">
            {LAUNCHER_APPS.map((appId) => {
              const meta = getAppMeta(appId);
              return (
                <li key={appId}>
                  <button
                    type="button"
                    className="mobile-app-icon"
                    onClick={() => navigate(meta.defaultRoute)}
                  >
                    <PixelIcon name={meta.icon} size={46} />
                    <span>{meta.shortName}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" className="retro-btn" onClick={() => navigate("/")}>
              <Home size={14} aria-hidden="true" />
              Home
            </button>
            <button type="button" className="retro-btn" onClick={() => navigate("/help")}>
              <HelpCircle size={14} aria-hidden="true" />
              Help
            </button>
          </div>
        </div>
      ) : null}

      {!launcherOpen ? (
        <nav className="mobile-dock" aria-label="Dock">
          <button
            type="button"
            className="mobile-dock__button"
            onClick={() => navigate("/")}
            aria-current={route === "/" ? "page" : undefined}
          >
            <Home size={22} aria-hidden="true" />
            <span>Home</span>
          </button>
          <button
            type="button"
            className="mobile-dock__button"
            aria-haspopup="dialog"
            aria-expanded={launcherOpen}
            onClick={() => setLauncherOpen(true)}
          >
            <LayoutGrid size={22} aria-hidden="true" />
            <span>All apps</span>
          </button>
          <button
            type="button"
            className="mobile-dock__button"
            onClick={() => navigate("/contact")}
            aria-current={route === "/contact" ? "page" : undefined}
          >
            <Mail size={22} aria-hidden="true" />
            <span>Contact</span>
          </button>
          <button
            type="button"
            className="mobile-dock__button"
            onClick={() => navigate("/help")}
            aria-current={route === "/help" ? "page" : undefined}
          >
            <HelpCircle size={22} aria-hidden="true" />
            <span>Help</span>
          </button>
        </nav>
      ) : null}
    </div>
  );
}
