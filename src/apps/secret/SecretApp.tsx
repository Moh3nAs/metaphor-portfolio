"use client";

import { Award, CheckCircle2, KeyRound, Lock, Sparkles } from "lucide-react";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { RetroButton } from "@/components/ui/RetroControls";
import { easterEggs } from "@/content/easter-eggs/registry";
import { profile } from "@/content/profile";
import { useAppRuntime } from "@/os/runtime/AppRuntimeContext";
import { useDesktopStore } from "@/stores/desktopStore";

const TOTAL_EGGS = easterEggs.length;

/**
 * Secret room: locked until the Konami code easter egg is unlocked. Once open
 * it shows a genuine certificate based on the visitor's persisted progress and
 * gentle nudges towards the surprises they have not found yet.
 */
export default function SecretApp() {
  const runtime = useAppRuntime();
  const unlockedEggs = useDesktopStore((state) => state.unlockedEggs);
  const isUnlocked = unlockedEggs.includes("konami");

  if (!isUnlocked) {
    return (
      <div className="app-page">
        <div className="app-scroll">
          <header className="app-header">
            <p className="app-header__eyebrow">Secret room</p>
            <h1 className="app-header__title">Access restricted</h1>
            <p className="app-header__description">
              This room appears on the desktop only for visitors who know a certain old code.
            </p>
          </header>
          <div className="app-section">
            <div className="app-card mx-auto max-w-lg space-y-4 p-5 text-center">
              <span
                className="mx-auto flex h-16 w-16 items-center justify-center bg-win-gray"
                style={{ boxShadow: "var(--bevel-window)" }}
                aria-hidden="true"
              >
                <Lock size={30} />
              </span>
              <h2 className="font-pixel text-base">LOCKED</h2>
              <p className="text-sm leading-relaxed">
                The door has no handle and no password box. It only listens for a legendary cheat
                code from the arcade era.
              </p>
              <p className="border border-dashed border-win-shadow bg-win-field p-3 text-xs leading-relaxed text-win-muted">
                <KeyRound size={14} className="me-1.5 inline" aria-hidden="true" />
                Hint: on the desktop (not while typing in a text field), press{" "}
                <kbd className="retro-kbd">↑</kbd> <kbd className="retro-kbd">↑</kbd>{" "}
                <kbd className="retro-kbd">↓</kbd> <kbd className="retro-kbd">↓</kbd> and finish the
                classic sequence with <kbd className="retro-kbd">B</kbd> then{" "}
                <kbd className="retro-kbd">A</kbd>.
              </p>
              <p className="text-xs leading-relaxed text-win-muted">
                Not in the mood for secrets? The professional stuff is never locked away — it is
                all in the Start menu.
              </p>
              <RetroButton onClick={() => runtime.openApp("projects", "/projects")}>
                <Sparkles size={14} aria-hidden="true" />
                Explore the projects instead
              </RetroButton>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const found = easterEggs.filter((egg) => unlockedEggs.includes(egg.id));
  const missing = easterEggs.filter((egg) => !unlockedEggs.includes(egg.id));

  return (
    <div className="app-page">
      <div className="app-scroll">
        <header className="app-header">
          <p className="app-header__eyebrow">Secret room · Unlocked</p>
          <h1 className="app-header__title">Welcome, curious visitor</h1>
          <p className="app-header__description">
            You found the room. Here is what you have discovered so far.
          </p>
        </header>

        <div className="app-section space-y-4">
          <section
            aria-labelledby="certificate-heading"
            className="app-card mx-auto max-w-xl border-4 border-double border-win-shadow p-5 text-center"
          >
            <Award size={34} className="mx-auto" aria-hidden="true" />
            <p className="mt-2 font-pixel text-[10px] tracking-widest text-win-muted">
              MOHSEN OS 98 · DEPARTMENT OF GOOD CURIOSITY
            </p>
            <h2 id="certificate-heading" className="mt-2 font-pixel text-base leading-relaxed">
              Certificate of Curiosity
            </h2>
            <p className="mt-2 text-sm leading-relaxed">Awarded to</p>
            <p className="mt-1 font-pixel text-lg">A VERY CURIOUS VISITOR</p>
            <p className="mt-2 text-sm leading-relaxed">
              for successfully entering the Konami code and discovering{" "}
              <strong>
                {found.length} of {TOTAL_EGGS}
              </strong>{" "}
              hidden easter eggs in {profile.name}&apos;s portfolio.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <span className="retro-badge">
                <CheckCircle2 size={12} aria-hidden="true" />
                {found.length} / {TOTAL_EGGS} found
              </span>
              <span className="retro-badge retro-badge--neutral">
                <PixelIcon name="secret" size={14} />
                Secret shortcut unlocked
              </span>
            </div>
          </section>

          <section aria-labelledby="eggs-found-heading" className="app-card">
            <h2 id="eggs-found-heading" className="font-pixel text-sm">
              DISCOVERED ({found.length})
            </h2>
            <ul className="mt-2 space-y-2">
              {found.map((egg) => (
                <li key={egg.id} className="flex items-start gap-2.5 text-sm">
                  <CheckCircle2
                    size={16}
                    className="mt-0.5 shrink-0"
                    style={{ color: "var(--success)" }}
                    aria-hidden="true"
                  />
                  <span>
                    <strong>{egg.name}</strong>
                    <span className="block text-xs leading-relaxed text-win-muted">{egg.reward}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {missing.length > 0 ? (
            <section aria-labelledby="eggs-missing-heading" className="app-card">
              <h2 id="eggs-missing-heading" className="font-pixel text-sm">
                STILL HIDING ({missing.length})
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-win-muted">
                These exist, and they are all reachable from the desktop or accessories without
                leaving the site. No special knowledge required — only a little poking around.
              </p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {missing.map((egg) => (
                  <li key={egg.id} className="retro-tag">
                    <Lock size={11} className="me-1 inline" aria-hidden="true" />
                    ???
                  </li>
                ))}
              </ul>
            </section>
          ) : (
            <section className="app-card text-sm leading-relaxed">
              <h2 className="font-pixel text-sm">ALL SECRETS FOUND</h2>
              <p className="mt-1">
                All {TOTAL_EGGS} easter eggs discovered. Clippy would salute you, if it had hands.
              </p>
            </section>
          )}

          <div className="flex flex-wrap gap-2">
            <RetroButton onClick={() => runtime.openApp("contact", "/contact")}>
              Get in touch with the human behind the OS
            </RetroButton>
            <RetroButton onClick={() => runtime.openApp("projects", "/projects")}>
              Back to the serious stuff
            </RetroButton>
          </div>
        </div>
      </div>
    </div>
  );
}
