"use client";

import { Building2, CalendarClock, CheckCircle2, Info } from "lucide-react";
import { useState } from "react";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { experience } from "@/content/experience";

const PLACEHOLDER_LABELS: Record<string, string> = {
  period: "Period / dates",
  organizationName: "Organization name",
  technologies: "Role-specific technologies",
  roleTitle: "Role title",
};

/**
 * Experience: company records presented as selectable folders with a detail
 * pane. Fields that were not present in the brief are labelled as editable
 * placeholders instead of being invented.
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
          Professional experience from the supplied brief, organised as folders. Missing dates and
          company names stay marked as placeholders.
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
                {selected.period ? (
                  <span className="retro-tag">
                    <CalendarClock size={12} className="me-1" aria-hidden="true" />
                    {selected.period}
                  </span>
                ) : (
                  <span className="retro-tag">
                    <CalendarClock size={12} className="me-1" aria-hidden="true" />
                    Period not provided
                  </span>
                )}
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
            {selected.technologies.length > 0 ? (
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {selected.technologies.map((technology) => (
                  <li key={technology} className="retro-tag">
                    {technology}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-xs text-win-muted">None specified in the supplied brief.</p>
            )}
            {selected.techNote ? (
              <p className="mt-2 flex gap-2 border border-dashed border-win-shadow p-2 text-xs leading-relaxed text-win-muted">
                <Info size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{selected.techNote}</span>
              </p>
            ) : null}

            {selected.placeholderFields.length > 0 ? (
              <div className="mt-4">
                <h3 className="font-pixel text-xs">EDITABLE PLACEHOLDERS</h3>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {selected.placeholderFields.map((field) => (
                    <li key={field} className="retro-badge retro-badge--warning normal-case">
                      {PLACEHOLDER_LABELS[field] ?? field}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-win-muted">
                  Update these fields in <code className="font-mono">src/content/experience.ts</code>
                  . Nothing is displayed as fact until you add it.
                </p>
              </div>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}
