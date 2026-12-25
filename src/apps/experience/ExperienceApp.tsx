"use client";

import { Building2, CalendarClock, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { experience } from "@/content/experience";

/**
 * Experience: career records presented as selectable folders with a detail
 * pane, all sourced from Mohsen's resume.
 */
export default function ExperienceApp() {
  const [selectedId, setSelectedId] = useState<string>(experience[0]?.id ?? "");
  const selected = experience.find((entry) => entry.id === selectedId) ?? experience[0];

  if (!selected) {
    return (
      <div className="app-page flex h-full items-center justify-center p-6 text-sm text-win-muted">
        No experience entries have been added yet.
      </div>
    );
  }

  return (
    <div className="app-page flex h-full min-h-0 flex-col">
      <header className="app-header shrink-0">
        <p className="app-header__eyebrow">Experience</p>
        <h1 className="app-header__title">Career records</h1>
        <p className="app-header__description">
          Professional experience from Mohsen&apos;s resume, organised as folders.
        </p>
      </header>

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <nav
          aria-label="Experience records"
          className="shrink-0 border-b border-win-shadow p-2 shadow-[0_1px_0_var(--win-highlight)] md:w-64 md:overflow-y-auto md:border-b-0 md:border-e md:shadow-[1px_0_0_var(--win-highlight)]"
        >
          <p className="px-1 pb-2 font-pixel text-[10px] text-win-muted">
            {experience.length} RECORDS
          </p>
          <div className="flex gap-1.5 overflow-x-auto md:flex-col md:overflow-visible">
            {experience.map((entry) => {
              const isSelected = entry.id === selected.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedId(entry.id)}
                  className={`flex min-w-[190px] items-start gap-2.5 px-2.5 py-2 text-start text-xs md:w-full ${
                    isSelected
                      ? "bg-win-accent text-win-accent-text"
                      : "text-win-text hover:bg-win-light"
                  }`}
                >
                  <PixelIcon name="folder" size={26} />
                  <span className="min-w-0">
                    <span className="block font-bold leading-snug">{entry.organization}</span>
                    <span className="mt-0.5 block text-[11px] leading-snug opacity-85">
                      {entry.role}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        <section
          key={selected.id}
          aria-label={`${selected.organization} record`}
          className="min-h-0 flex-1 overflow-y-auto p-4"
        >
          <div className="app-card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-pixel text-[10px] text-win-muted">RECORD</p>
                <h2 className="mt-1 font-pixel text-base leading-snug">{selected.organization}</h2>
                <p className="mt-1 flex items-center gap-1.5 text-sm font-bold">
                  <Building2 size={14} aria-hidden="true" />
                  {selected.role}
                </p>
              </div>
              <div className="text-xs">
                <span className="retro-tag">
                  <CalendarClock size={12} className="me-1" aria-hidden="true" />
                  {selected.period}
                </span>
              </div>
            </div>

            <p className="mt-3 max-w-[70ch] text-sm leading-relaxed">{selected.summary}</p>

            <h3 className="mt-4 font-pixel text-xs">WHAT I DID</h3>
            <ul className="mt-2 space-y-1.5 text-sm">
              {selected.highlights.map((highlight) => (
                <li key={highlight} className="flex gap-2">
                  <CheckCircle2
                    size={15}
                    className="mt-0.5 shrink-0"
                    style={{ color: "var(--success)" }}
                    aria-hidden="true"
                  />
                  <span className="leading-relaxed">{highlight}</span>
                </li>
              ))}
            </ul>

            <h3 className="mt-4 font-pixel text-xs">TECHNOLOGIES NAMED FOR THIS WORK</h3>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {selected.technologies.map((technology) => (
                <li key={technology} className="retro-tag">
                  {technology}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
