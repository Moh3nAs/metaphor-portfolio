import type { Metadata } from "next";
import Link from "next/link";
import { SeoPage } from "@/components/seo/SeoPage";
import { experience } from "@/content/experience";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Experience",
  description:
    "Professional experience of Mohsen Aslani: rebuilding a large organizational automation platform at Faragostar, independently developing an industrial construction platform at Ferinio, and a Civil Engineering background.",
  path: "/experience",
  type: "article",
});

export default function ExperiencePage() {
  return (
    <SeoPage>
      <h1>Experience</h1>
      <p className="max-w-[72ch]">
        Front-End Developer with experience in large organizational platforms and industrial
        construction software, following a Civil Engineering background in consulting.
      </p>

      {experience.map((entry) => (
        <article key={entry.id} className="seo-card">
          <h2>
            {entry.role} — {entry.organization}
          </h2>
          <p className="text-xs font-bold">{entry.period}</p>
          <p className="mt-2">{entry.summary}</p>
          <ul>
            {entry.highlights.map((highlight) => (
              <li key={highlight}>{highlight}</li>
            ))}
          </ul>
          <p className="mt-2 text-xs">
            <strong>Named technologies:</strong> {entry.technologies.join(", ")}
          </p>
        </article>
      ))}

      <p className="mt-4">
        See the related <Link href="/projects">projects</Link> and{" "}
        <Link href="/skills">skills</Link>, or download the <Link href="/resume">resume</Link>.
      </p>
    </SeoPage>
  );
}
