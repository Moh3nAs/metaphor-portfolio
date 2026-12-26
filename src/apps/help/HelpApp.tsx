"use client";

import {
  Accessibility,
  CircleHelp,
  Keyboard,
  Lightbulb,
  MousePointerClick,
  PencilRuler,
  Rocket,
  Wrench,
} from "lucide-react";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { shortcutGroups } from "@/os/shortcuts/registry";
import { useAppRuntime } from "@/os/runtime/AppRuntimeContext";
import { RetroButton } from "@/components/ui/RetroControls";

type HelpSectionId = "start" | "shortcuts" | "tips" | "accessibility" | "content" | "troubleshooting";

const HELP_NAV: Array<{ id: HelpSectionId; label: string; icon: typeof Rocket }> = [
  { id: "start", label: "Getting started", icon: Rocket },
  { id: "shortcuts", label: "Keyboard shortcuts", icon: Keyboard },
  { id: "tips", label: "Tips & tricks", icon: Lightbulb },
  { id: "accessibility", label: "Accessibility", icon: Accessibility },
  { id: "content", label: "Content status", icon: PencilRuler },
  { id: "troubleshooting", label: "Troubleshooting", icon: Wrench },
];

function KeyCaps({ keys }: { keys: string[] }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {keys.map((key, index) => (
        <span key={`${key}-${index}`} className="inline-flex items-center gap-1">
          {index > 0 ? (
            <span className="text-[10px] text-win-muted" aria-hidden="true">
              +
            </span>
          ) : null}
          <kbd className="retro-kbd">{key}</kbd>
        </span>
      ))}
    </span>
  );
}

function ShortcutAlternatives({ keys }: { keys: string[][] }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {keys.map((combo, index) => (
        <span key={combo.join("+")} className="inline-flex items-center gap-1.5">
          {index > 0 ? (
            <span className="text-[10px] uppercase text-win-muted">or</span>
          ) : null}
          <KeyCaps keys={combo} />
        </span>
      ))}
    </span>
  );
}

function HelpCard({
  id,
  title,
  icon,
  sectionRef,
  children,
}: {
  id: HelpSectionId;
  title: string;
  icon: ReactNode;
  sectionRef: (node: HTMLElement | null) => void;
  children: ReactNode;
}) {
  const headingId = `help-${id}-heading`;
  return (
    <section
      id={`help-${id}`}
      ref={sectionRef}
      aria-labelledby={headingId}
      className="app-card scroll-mt-2"
    >
      <h2 id={headingId} className="flex items-center gap-2 font-pixel text-sm">
        {icon}
        {title.toUpperCase()}
      </h2>
      <div className="mt-3 space-y-3 text-sm leading-relaxed">{children}</div>
    </section>
  );
}

/**
 * Help: the visitor manual. Shortcut documentation is rendered from the same
 * registry that powers the global listener, so it cannot drift from behaviour.
 */
export default function HelpApp() {
  const runtime = useAppRuntime();
  const sectionRefs = useRef<Partial<Record<HelpSectionId, HTMLElement | null>>>({});
  const [active, setActive] = useState<HelpSectionId>("start");

  const goTo = useCallback((id: HelpSectionId) => {
    setActive(id);
    sectionRefs.current[id]?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, []);

  return (
    <div className="app-page flex h-full min-h-0 flex-col">
      <header className="app-header shrink-0">
        <p className="app-header__eyebrow">Help</p>
        <h1 className="app-header__title">Mohsen OS 98 help center</h1>
        <p className="app-header__description">
          Everything you need to navigate the desktop, find my professional work and play the
          built-in games.
        </p>
      </header>

      <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
        <nav
          aria-label="Help topics"
          className="shrink-0 border-b border-win-shadow p-2 shadow-[0_1px_0_var(--win-highlight)] sm:w-48 sm:overflow-y-auto sm:border-b-0 sm:border-e sm:shadow-[1px_0_0_var(--win-highlight)]"
        >
          <p className="hidden px-1 pb-2 font-pixel text-[10px] text-win-muted sm:block">TOPICS</p>
          <div className="flex gap-1 overflow-x-auto sm:flex-col sm:overflow-visible">
            {HELP_NAV.map((item) => {
              const Icon = item.icon;
              const isActive = active === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? "true" : undefined}
                  onClick={() => goTo(item.id)}
                  className={`flex min-w-[150px] items-center gap-2 px-2.5 py-2 text-start text-xs sm:w-full ${
                    isActive ? "bg-win-accent text-win-accent-text" : "hover:bg-win-light"
                  }`}
                >
                  <Icon size={15} className="shrink-0" aria-hidden="true" />
                  <span className="font-bold leading-snug">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
          <div className="space-y-4">
            <HelpCard
              id="start"
              title="Getting started"
              icon={<Rocket size={15} aria-hidden="true" />}
              sectionRef={(node) => {
                sectionRefs.current.start = node;
              }}
            >
              <ol className="list-decimal space-y-2 ps-5">
                <li>
                  <strong>The desktop is the home screen.</strong> Every icon opens a real
                  application in its own window.
                </li>
                <li>
                  <strong>Open anything from the Start menu.</strong> Programs holds the portfolio
                  apps, Games holds Minesweeper and Snake, Accessories holds Notepad, Terminal and
                  Paint, and Settings opens the Control Panel.
                </li>
                <li>
                  <strong>Use the taskbar to switch windows.</strong> Click a window&apos;s taskbar
                  button to focus it, or click the active one to minimize it. The tray at the end
                  toggles Clippy, mutes sounds and shows the desktop.
                </li>
                <li>
                  <strong>Every window has its own address.</strong> The address bar shows a real
                  URL. Refreshing the page or sharing the link reopens the same app at the same
                  page, and Back/Forward work both in the window toolbar and in the browser.
                </li>
                <li>
                  <strong>Drag title bars to move windows</strong> and drag any edge or corner to
                  resize. Double-click a title bar to maximize or restore.
                </li>
              </ol>
              <div className="flex flex-wrap gap-2 pt-1">
                <RetroButton compact onClick={() => runtime.openApp("projects", "/projects")}>
                  Open Projects
                </RetroButton>
                <RetroButton compact onClick={() => runtime.openApp("resume", "/resume")}>
                  Open Resume
                </RetroButton>
                <RetroButton
                  compact
                  onClick={() => runtime.openApp("control-panel", "/control-panel")}
                >
                  Open Control Panel
                </RetroButton>
              </div>
            </HelpCard>

            <HelpCard
              id="shortcuts"
              title="Keyboard shortcuts"
              icon={<Keyboard size={15} aria-hidden="true" />}
              sectionRef={(node) => {
                sectionRefs.current.shortcuts = node;
              }}
            >
              <p className="text-xs text-win-muted">
                These lists are generated from the shortcut registry that the operating system and
                applications actually implement.
              </p>
              {shortcutGroups.map((group) => (
                <div key={group.title}>
                  <h3 className="font-pixel text-xs">{group.title.toUpperCase()}</h3>
                  <p className="mt-0.5 text-xs text-win-muted">{group.description}</p>
                  <dl className="mt-2 divide-y divide-win-shadow border-y border-win-shadow">
                    {group.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-1.5"
                      >
                        <dt>
                          <ShortcutAlternatives keys={item.keys} />
                        </dt>
                        <dd className="min-w-0 flex-1 basis-52 text-xs leading-relaxed">
                          {item.description}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
              <p className="flex items-start gap-2 border border-dashed border-win-shadow p-2 text-xs leading-relaxed text-win-muted">
                <CircleHelp size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>
                  System shortcuts are ignored while you type in a text field, so keys such as
                  Ctrl+Shift+Backspace keep working normally inside forms and Notepad. Only
                  browser- and operating-system-safe combinations are bound here; Windows keeps
                  Ctrl+Esc, Alt+Tab and Alt+F4 for itself, so those never reach a web page.
                </span>
              </p>
            </HelpCard>

            <HelpCard
              id="tips"
              title="Tips & tricks"
              icon={<Lightbulb size={15} aria-hidden="true" />}
              sectionRef={(node) => {
                sectionRefs.current.tips = node;
              }}
            >
              <ul className="space-y-2">
                <li className="flex gap-2">
                  <MousePointerClick size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>
                    <strong>Desktop icons:</strong> double-click (or tap on touch screens) to open.
                    Press <kbd className="retro-kbd">F2</kbd> or right-click to rename. Drag icons
                    to move them: they snap to grid cells, and a drop on an occupied cell is
                    rejected so the icon returns to where it was. With an icon focused,{" "}
                    <kbd className="retro-kbd">Ctrl</kbd>+arrow keys move it one cell. Drag a saved
                    note onto the Recycle Bin to delete it; main icons cannot be deleted.
                  </span>
                </li>
                <li className="flex gap-2">
                  <MousePointerClick size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>
                    <strong>Right-click the desktop</strong> to refresh, arrange icons, change the
                    wallpaper, open display settings or read &ldquo;About This Computer&rdquo;.
                  </span>
                </li>
                <li className="flex gap-2">
                  <MousePointerClick size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>
                    <strong>Search</strong> from the Start menu or with{" "}
                    <kbd className="retro-kbd">Ctrl</kbd>+<kbd className="retro-kbd">Shift</kbd>+
                    <kbd className="retro-kbd">F</kbd> to jump straight to apps, projects,
                    experience or skills.
                  </span>
                </li>
                <li className="flex gap-2">
                  <MousePointerClick size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>
                    <strong>Clippy</strong> offers contextual tips. Click it for another tip, dismiss
                    its bubble, or turn it off completely from the tray, Control Panel, or by asking
                    nicely.
                  </span>
                </li>
                <li className="flex gap-2">
                  <MousePointerClick size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>
                    <strong>Notepad:</strong> write a note and press{" "}
                    <kbd className="retro-kbd">Ctrl</kbd>+<kbd className="retro-kbd">S</kbd> (or
                    Save) to name it and place it on the desktop. Up to 3 saved notes are kept;
                    reopen them from their desktop icon or the Notepad strip, and delete them from
                    either place.
                  </span>
                </li>
                <li className="flex gap-2">
                  <MousePointerClick size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>
                    <strong>Terminal</strong> is safe and simulated. Type{" "}
                    <code className="font-mono">help</code> there to discover commands such as{" "}
                    <code className="font-mono">open projects</code> and{" "}
                    <code className="font-mono">neofetch</code>.
                  </span>
                </li>
                <li className="flex gap-2">
                  <MousePointerClick size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>
                    <strong>Window limit:</strong> by default up to 8 windows can be open at once.
                    When you hit the limit, a dialog lets you close one to make room. You can raise
                    the limit to 12 in Control Panel → Windows.
                  </span>
                </li>
                <li className="flex gap-2">
                  <MousePointerClick size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>
                    <strong>Hidden surprises:</strong> there are four easter eggs scattered around
                    the OS. This manual will not spoil them.
                  </span>
                </li>
              </ul>
            </HelpCard>

            <HelpCard
              id="accessibility"
              title="Accessibility"
              icon={<Accessibility size={15} aria-hidden="true" />}
              sectionRef={(node) => {
                sectionRefs.current.accessibility = node;
              }}
            >
              <ul className="list-disc space-y-1.5 ps-5">
                <li>
                  <strong>Keyboard-only windows:</strong> focus a window&apos;s title bar and use the
                  arrow keys to move it, <kbd className="retro-kbd">Shift</kbd>+arrow keys to
                  resize, and <kbd className="retro-kbd">Enter</kbd> to maximize or restore.
                </li>
                <li>
                  <strong>Focus management:</strong> opening a window or dialog moves focus into it;
                  closing a dialog returns focus to the control that opened it.{" "}
                  <kbd className="retro-kbd">Esc</kbd> closes menus and dialogs.
                </li>
                <li>
                  <strong>Screen readers:</strong> window changes, game results, Notepad save state
                  and form errors are announced through polite live regions. Decorative pixel art
                  is hidden from assistive technology; meaningful icons keep labels.
                </li>
                <li>
                  <strong>Appearance:</strong> Control Panel → Accessibility offers high contrast,
                  larger text and a reduced-motion mode. The OS also respects your device&apos;s
                  reduced-motion setting by default.
                </li>
                <li>
                  <strong>Printing:</strong> &ldquo;Print resume&rdquo; hides the desktop and prints a clean,
                  print-optimised copy of the resume. The same server-rendered content is available
                  without JavaScript.
                </li>
                <li>
                  <strong>Touch:</strong> on phones and narrow windows the site switches to a
                  full-screen mobile OS with a launcher, swipe-friendly Snake controls and Flag mode
                  for Minesweeper.
                </li>
              </ul>
            </HelpCard>

            <HelpCard
              id="content"
              title="Content status"
              icon={<PencilRuler size={15} aria-hidden="true" />}
              sectionRef={(node) => {
                sectionRefs.current.content = node;
              }}
            >
              <p>
                Professional details come from my resume. The resume PDF, print view and Resume app
                all use the same content files.
              </p>
              <ul className="list-disc space-y-1.5 ps-5">
                <li>
                  <strong>Resume:</strong> the downloadable PDF is generated from the same content
                  as the Resume app and the print view.
                </li>
                <li>
                  <strong>Project case studies:</strong> Fabrinow&apos;s public website and the
                  panel I designed are linked from its case study. The organizational automation
                  platform has not been publicly released, so it has no screenshots or public demo
                  or source links.
                </li>
                <li>
                  <strong>Contact:</strong> email, phone, location, LinkedIn and GitHub are listed
                  in Contact and on the resume. The message form reports honestly when server-side
                  email delivery is not configured or fails.
                </li>
                <li>
                  <strong>Language:</strong> English is the only active interface language.
                  Persian/RTL is planned but not implemented.
                </li>
              </ul>
              <p className="text-xs text-win-muted">
                All of this lives in <code className="font-mono">src/content/</code> — editing
                those files updates every application at once.
              </p>
            </HelpCard>

            <HelpCard
              id="troubleshooting"
              title="Troubleshooting"
              icon={<Wrench size={15} aria-hidden="true" />}
              sectionRef={(node) => {
                sectionRefs.current.troubleshooting = node;
              }}
            >
              <dl className="space-y-2.5">
                <div>
                  <dt className="font-bold">My notes, settings or drawing disappeared.</dt>
                  <dd className="text-xs leading-relaxed text-win-muted">
                    Preferences, saved Notepad notes, Paint artwork, game scores and unlocked secrets
                    are stored in this browser&apos;s local storage. Private browsing, clearing site
                    data or switching browsers starts fresh. If storage is blocked, Notepad and
                    games warn you instead of pretending to save.
                  </dd>
                </div>
                <div>
                  <dt className="font-bold">The contact form says email delivery is not configured.</dt>
                  <dd className="text-xs leading-relaxed text-win-muted">
                    That is the real status: the server needs RESEND_API_KEY, CONTACT_TO_EMAIL and
                    CONTACT_FROM_EMAIL before it can send messages. Nothing is reported as sent
                    unless the email service accepted it.
                  </dd>
                </div>
                <div>
                  <dt className="font-bold">A window opened behind the current one.</dt>
                  <dd className="text-xs leading-relaxed text-win-muted">
                    Apps opened from Terminal or links open in their own window. Use the taskbar
                    or F6 to switch. Opening an app that is already running focuses its
                    existing window instead of creating a duplicate.
                  </dd>
                </div>
                <div>
                  <dt className="font-bold">I refreshed and landed on the desktop.</dt>
                  <dd className="text-xs leading-relaxed text-win-muted">
                    The URL always mirrors the active window. Refreshing reopens that app; the
                    desktop URL is simply <code className="font-mono">/</code>.
                  </dd>
                </div>
                <div>
                  <dt className="font-bold">I want to start over.</dt>
                  <dd className="text-xs leading-relaxed text-win-muted">
                    Control Panel → System → &ldquo;Reset all preferences&rdquo; restores default
                    settings. Notepad and Paint have their own New/Reset actions, and the Recycle
                    Bin can put its relics back.
                  </dd>
                </div>
              </dl>
              <p className="flex items-center gap-2 pt-1 text-xs text-win-muted">
                <PixelIcon name="help" size={20} />
                Still stuck? The Contact app is the best place to reach me.
              </p>
            </HelpCard>
          </div>
        </div>
      </div>
    </div>
  );
}
