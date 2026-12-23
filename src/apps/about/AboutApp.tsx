"use client";

import Image from "next/image";
import { Briefcase, FolderOpen, Mail, MapPin, Sparkles } from "lucide-react";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { RetroButton } from "@/components/ui/RetroControls";
import { avatarPath, profile } from "@/content/profile";
import { useAppRuntime } from "@/os/runtime/AppRuntimeContext";

function PlaceholderNote({ children }: { children: string }) {
  return (
    <p className="border border-dashed border-win-shadow px-2 py-1.5 text-xs leading-relaxed text-win-muted">
      <span className="retro-badge retro-badge--warning me-1.5 align-middle">Placeholder</span>
      {children}
    </p>
  );
}

/** About Me: the personal and professional profile, rendered from content data. */
export default function AboutApp() {
  const runtime = useAppRuntime();

  return (
    <div className="app-page">
      <div className="app-scroll">
        <header className="app-header">
          <p className="app-header__eyebrow">About Me</p>
          <h1 className="app-header__title">
            {profile.name}{" "}
            <span lang="fa" dir="rtl" className="font-persian text-base font-normal opacity-90">
              ({profile.persianName})
            </span>
          </h1>
          <p className="app-header__description">{profile.tagline}</p>
        </header>

        <div className="app-section grid gap-4 md:grid-cols-[220px_minmax(0,1fr)]">
          <aside className="space-y-3">
            <figure className="app-card p-2">
              <Image
                src={avatarPath}
                alt={profile.avatarAlt}
                width={288}
                height={216}
                unoptimized
                priority={false}
                className="pixelated h-auto w-full"
              />
              <figcaption className="mt-2 text-center text-[11px] leading-snug text-win-muted">
                Original pixel art: the developer&apos;s CRT workstation.
              </figcaption>
            </figure>

            <section className="app-card space-y-2 text-xs" aria-label="Quick facts">
              <h2 className="font-pixel text-[11px]">QUICK FACTS</h2>
              <p className="flex items-start gap-2">
                <Briefcase size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>
                  <strong className="block">{profile.role}</strong>
                  Current focus: Next.js, React, TypeScript
                </span>
              </p>
              <p className="flex items-start gap-2">
                <MapPin size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>
                  <strong className="block">Location</strong>
                  {profile.location ?? "Not supplied yet"}
                </span>
              </p>
              {profile.location === null ? (
                <PlaceholderNote>
                  Location was not included in the brief. Add it to src/content/profile.ts.
                </PlaceholderNote>
              ) : null}
            </section>
          </aside>

          <div className="min-w-0 space-y-4">
            <section className="app-card app-prose" aria-labelledby="about-bio-heading">
              <h2 id="about-bio-heading" className="font-pixel text-sm">
                HELLO, I&apos;M MOHSEN
              </h2>
              <div className="mt-2 space-y-2.5 text-sm">
                {profile.longBio.map((paragraph) => (
                  <p key={paragraph.slice(0, 32)}>{paragraph}</p>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <RetroButton onClick={() => runtime.openApp("projects", "/projects")}>
                  <FolderOpen size={14} aria-hidden="true" />
                  View projects
                </RetroButton>
                <RetroButton onClick={() => runtime.openApp("resume", "/resume")}>
                  <PixelIcon name="resume" size={14} />
                  Open resume
                </RetroButton>
                <RetroButton onClick={() => runtime.openApp("contact", "/contact")}>
                  <Mail size={14} aria-hidden="true" />
                  Get in touch
                </RetroButton>
              </div>
            </section>

            <section className="app-card" aria-labelledby="about-interests-heading">
              <h2 id="about-interests-heading" className="flex items-center gap-2 font-pixel text-sm">
                <Sparkles size={14} aria-hidden="true" />
                PROFESSIONAL INTERESTS
              </h2>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {profile.professionalInterests.map((interest) => (
                  <li key={interest} className="retro-tag">
                    {interest}
                  </li>
                ))}
              </ul>
            </section>

            <section className="app-card" aria-labelledby="about-philosophy-heading">
              <h2 id="about-philosophy-heading" className="font-pixel text-sm">
                HOW I WORK
              </h2>
              <ol className="mt-3 space-y-2 text-sm">
                {profile.workingPhilosophy.map((principle, index) => (
                  <li key={principle} className="flex gap-2">
                    <span className="retro-badge shrink-0">{index + 1}</span>
                    <span className="leading-relaxed">{principle}</span>
                  </li>
                ))}
              </ol>
            </section>

            <section className="app-card" aria-labelledby="about-personal-heading">
              <h2 id="about-personal-heading" className="font-pixel text-sm">
                BEYOND CODE
              </h2>
              {profile.personalInterests ? (
                <ul className="mt-2 list-disc space-y-1 ps-5 text-sm">
                  {profile.personalInterests.map((interest) => (
                    <li key={interest}>{interest}</li>
                  ))}
                </ul>
              ) : (
                <div className="mt-2">
                  <PlaceholderNote>
                    Personal interests were not part of the supplied brief, so nothing has been
                    invented here. Add them to src/content/profile.ts when ready.
                  </PlaceholderNote>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
