import type { Metadata } from "next";
import Link from "next/link";
import { SeoPage } from "@/components/seo/SeoPage";
import { contactChannels } from "@/content/contact";
import { resumeAsset, resumeData } from "@/content/resume";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Resume",
  description:
    "Resume of Mohsen Aslani, Front-End Developer: professional summary, experience at Bahman Gostar and on an industrial construction platform, technical skills, education and languages.",
  path: "/resume",
  type: "article",
});

export default function ResumePage() {
  const configuredChannels = contactChannels.filter((channel) => channel.value !== null && channel.href !== null);
  return (
    <SeoPage>
      <header>
        <h1>{resumeData.profile.name}</h1>
        <p className="text-sm font-bold">
          {resumeData.profile.role} —{" "}
          <span lang="fa" dir="rtl" className="font-persian">
            {resumeData.profile.persianName}
          </span>
        </p>
        <p className="mt-1 text-sm">{resumeData.profile.tagline}</p>
        <p className="no-print mt-2 text-sm">
          <a href={resumeAsset.href} download={resumeAsset.downloadName} type="application/pdf">
            Download PDF
          </a>{" "}
          · The printable version of this page is what &ldquo;Print resume&rdquo; in the Resume app
          produces.
        </p>
        {resumeAsset.isDraft ? (
          <p className="mt-2 border border-dashed border-win-shadow p-2 text-xs">
            <strong>Draft resume:</strong> {resumeAsset.note}
          </p>
        ) : null}
      </header>

      <section>
        <h2>Professional summary</h2>
        <p>{resumeData.summary}</p>
      </section>

      <section>
        <h2>Experience</h2>
        {resumeData.experience.map((entry) => (
          <article key={entry.id} className="mt-3 break-inside-avoid">
            <h3>
              {entry.role} — {entry.organization}
            </h3>
            <p className="text-xs">
              <em>{entry.period}</em>
            </p>
            <ul>
              {entry.highlights.map((highlight) => (
                <li key={highlight}>{highlight}</li>
              ))}
            </ul>
            {entry.technologies.length > 0 ? (
              <p className="text-xs">
                <strong>Named technologies:</strong> {entry.technologies.join(", ")}
              </p>
            ) : null}
          </article>
        ))}
      </section>

      <section>
        <h2>Technical skills</h2>
        {resumeData.skillGroups.map((group) => (
          <p key={group.category} className="mt-1">
            <strong>{group.category}:</strong> {group.skills.join(" · ")}
          </p>
        ))}
      </section>

      <section>
        <h2>Education</h2>
        {resumeData.education.map((entry) => (
          <article key={entry.id} className="mt-2">
            <h3>
              {entry.degree}, {entry.field}
            </h3>
            <p className="text-xs">
              {[entry.institution ?? "Institution not provided", entry.period ?? "Period not provided", entry.location]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <p className="text-xs">{entry.notes}</p>
          </article>
        ))}
      </section>

      <section>
        <h2>Languages</h2>
        <ul>
          {resumeData.languages.map((language) => (
            <li key={language.id}>
              {language.name} — {language.level}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Contact</h2>
        {configuredChannels.length > 0 ? (
          <ul>
            {configuredChannels.map((channel) => (
              <li key={channel.id}>
                {channel.label}:{" "}
                {channel.href ? (
                  <a
                    href={channel.href}
                    target={channel.external ? "_blank" : undefined}
                    rel={channel.external ? "noopener noreferrer" : undefined}
                  >
                    {channel.value}
                  </a>
                ) : (
                  channel.value
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p>
            Direct contact details have not been configured yet. Use the{" "}
            <Link href="/contact">contact page</Link> — nothing is invented here.
          </p>
        )}
      </section>
    </SeoPage>
  );
}
