"use client";

import { Download, GraduationCap, Languages, Printer } from "lucide-react";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { RetroButton } from "@/components/ui/RetroControls";
import { contactChannels } from "@/content/contact";
import { resumeAsset, resumeData } from "@/content/resume";

/**
 * Resume: structured resume built from the content files, with a real PDF
 * download and a print button. Printing hides the OS shell and prints the
 * print-optimised server-rendered resume page behind it.
 */
export default function ResumeApp() {
  return (
    <div className="app-page">
      <div className="app-scroll">
        <header className="app-header">
          <p className="app-header__eyebrow">Resume</p>
          <h1 className="app-header__title">{resumeData.profile.name}</h1>
          <p className="app-header__description">
            {resumeData.profile.role} — {resumeData.profile.tagline}
          </p>
        </header>

        <div className="app-section flex flex-wrap items-center gap-2">
          <a
            className="retro-btn"
            href={resumeAsset.href}
            download={resumeAsset.downloadName}
            type="application/pdf"
          >
            <Download size={14} aria-hidden="true" />
            Download PDF
          </a>
          <RetroButton onClick={() => window.print()}>
            <Printer size={14} aria-hidden="true" />
            Print resume
          </RetroButton>
          <span className="text-xs text-win-muted">
            Printing uses a clean, print-optimised copy of this page.
          </span>
        </div>

        <div className="app-section grid gap-4 md:grid-cols-[minmax(0,1fr)_240px]">
          <div className="space-y-4">
            <section className="app-card" aria-labelledby="resume-summary-heading">
              <h2 id="resume-summary-heading" className="font-pixel text-sm">
                PROFESSIONAL SUMMARY
              </h2>
              <p className="mt-2 max-w-[72ch] text-sm leading-relaxed">{resumeData.summary}</p>
            </section>

            <section className="app-card" aria-labelledby="resume-experience-heading">
              <h2 id="resume-experience-heading" className="font-pixel text-sm">
                EXPERIENCE
              </h2>
              <div className="mt-3 space-y-4">
                {resumeData.experience.map((entry) => (
                  <article
                    key={entry.id}
                    className="border-t border-win-shadow pt-3 first:border-t-0 first:pt-0"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <h3 className="text-sm font-bold">
                        {entry.role} — {entry.organization}
                      </h3>
                      <span className="text-xs text-win-muted">{entry.period}</span>
                    </div>
                    <ul className="mt-2 list-disc space-y-1 ps-5 text-sm leading-relaxed">
                      {entry.highlights.map((highlight) => (
                        <li key={highlight}>{highlight}</li>
                      ))}
                    </ul>
                    {entry.technologies.length > 0 ? (
                      <p className="mt-2 text-xs text-win-muted">
                        <strong className="text-win-text">Named technologies:</strong>{" "}
                        {entry.technologies.join(", ")}
                      </p>
                    ) : null}
                  </article>
                ))}
              </div>
            </section>

            <section className="app-card" aria-labelledby="resume-education-heading">
              <h2
                id="resume-education-heading"
                className="flex items-center gap-2 font-pixel text-sm"
              >
                <GraduationCap size={15} aria-hidden="true" />
                EDUCATION
              </h2>
              <div className="mt-3 space-y-3">
                {resumeData.education.map((entry) => (
                  <article key={entry.id}>
                    <h3 className="text-sm font-bold">
                      {entry.degree}, {entry.field}
                    </h3>
                    <p className="mt-0.5 text-xs text-win-muted">
                      {[entry.institution, entry.period, entry.location].filter(Boolean).join(" — ")}
                    </p>
                    {entry.notes ? (
                      <p className="mt-1.5 text-xs leading-relaxed text-win-muted">{entry.notes}</p>
                    ) : null}
                  </article>
                ))}
              </div>
            </section>
          </div>

          <aside className="space-y-4">
            <section className="app-card" aria-labelledby="resume-contact-heading">
              <h2 id="resume-contact-heading" className="font-pixel text-sm">
                CONTACT
              </h2>
              <ul className="mt-2 space-y-2 text-xs">
                {contactChannels.map((channel) => (
                  <li key={channel.id}>
                    <span className="block text-win-muted">{channel.label}</span>
                    {channel.href ? (
                      <a
                        className="retro-link break-all"
                        href={channel.href}
                        target={channel.external ? "_blank" : undefined}
                        rel={channel.external ? "noopener noreferrer" : undefined}
                      >
                        {channel.value}
                      </a>
                    ) : (
                      <span className="break-all">{channel.value}</span>
                    )}
                  </li>
                ))}
              </ul>
            </section>

            <section className="app-card" aria-labelledby="resume-skills-heading">
              <h2 id="resume-skills-heading" className="font-pixel text-sm">
                TECHNICAL SKILLS
              </h2>
              <div className="mt-2 space-y-3">
                {resumeData.skillGroups.map((group) => (
                  <div key={group.category}>
                    <h3 className="text-xs font-bold">{group.category}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-win-muted">
                      {group.skills.join(" · ")}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="app-card" aria-labelledby="resume-languages-heading">
              <h2
                id="resume-languages-heading"
                className="flex items-center gap-2 font-pixel text-sm"
              >
                <Languages size={14} aria-hidden="true" />
                LANGUAGES
              </h2>
              <ul className="mt-2 space-y-1 text-sm">
                {resumeData.languages.map((language) => (
                  <li key={language.id} className="flex justify-between gap-2">
                    <span className="font-bold">{language.name}</span>
                    <span className="text-win-muted">{language.level}</span>
                  </li>
                ))}
              </ul>
            </section>

            <div className="app-card flex items-center gap-2 text-xs text-win-muted">
              <PixelIcon name="resume" size={22} />
              <span>PDF generated from the same content as this view.</span>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
