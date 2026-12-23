import type { Metadata } from "next";
import Link from "next/link";
import { SeoPage } from "@/components/seo/SeoPage";
import { siteConfig } from "@/config/site";
import { appMetadata } from "@/os/application-registry/metadata";
import { experience } from "@/content/experience";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";
import { skills } from "@/content/skills";

export const metadata: Metadata = {
  title: { absolute: siteConfig.title },
  description: siteConfig.description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: siteConfig.locale,
    url: "/",
    siteName: siteConfig.shortName,
    title: siteConfig.title,
    description: siteConfig.description,
    images: [
      {
        url: siteConfig.ogImage,
        width: siteConfig.ogImageWidth,
        height: siteConfig.ogImageHeight,
        alt: `${siteConfig.name} — ${siteConfig.role}, Mohsen OS 98 portfolio`,
      },
    ],
  },
};

const PUBLIC_APPS = appMetadata.filter((app) => app.category !== "hidden");

export default function HomePage() {
  return (
    <SeoPage>
      <h1>{profile.name}</h1>
      <p className="text-sm font-bold uppercase tracking-wide">
        {profile.role} · <span lang="fa" dir="rtl" className="font-persian">{profile.persianName}</span>
      </p>
      <p className="mt-3 max-w-[72ch] text-base">{profile.tagline}</p>
      <p className="mt-3 max-w-[72ch]">{profile.shortBio}</p>
      <p className="mt-3">
        This portfolio is an interactive Windows 98-inspired operating system. With JavaScript
        enabled you can open every section in draggable windows on the desktop; without it, or for
        search engines, every page is available as plain server-rendered HTML.
      </p>

      <div className="seo-card">
        <h2>Portfolio sections</h2>
        <ul>
          <li>
            <Link href="/about">About Me</Link> — full profile, approach to work and background.
          </li>
          <li>
            <Link href="/experience">Experience</Link> — Bahman Gostar, the industrial construction
            platform and Civil Engineering background.
          </li>
          <li>
            <Link href="/projects">Projects</Link> — two draft case studies with responsibilities,
            features and honest placeholders.
          </li>
          <li>
            <Link href="/skills">Skills</Link> — {skills.length} technologies and capabilities
            grouped by category.
          </li>
          <li>
            <Link href="/resume">Resume</Link> — full resume with PDF download and print view.
          </li>
          <li>
            <Link href="/contact">Contact</Link> — contact channels and a validated message form.
          </li>
          <li>
            <Link href="/help">Help</Link> — manual, keyboard shortcuts and accessibility notes.
          </li>
        </ul>
      </div>

      <div className="seo-card">
        <h2>Experience at a glance</h2>
        {experience.map((entry) => (
          <article key={entry.id}>
            <h3>
              {entry.role} — {entry.organization}
            </h3>
            <p>{entry.summary}</p>
          </article>
        ))}
        <p>
          <Link href="/experience">Read the full experience record</Link>.
        </p>
      </div>

      <div className="seo-card">
        <h2>Projects</h2>
        {projects.map((project) => (
          <article key={project.slug}>
            <h3>
              <Link href={`/projects/${project.slug}`}>{project.name}</Link>
            </h3>
            <p>{project.summary}</p>
          </article>
        ))}
      </div>

      <div className="seo-card">
        <h2>Built-in applications</h2>
        <p>
          Mohsen OS 98 registers {appMetadata.length} applications: portfolio apps, utilities,
          games and hidden surprises. Public applications:
        </p>
        <ul>
          {PUBLIC_APPS.map((app) => (
            <li key={app.id}>
              <Link href={app.defaultRoute}>{app.name}</Link> — {app.description}
            </li>
          ))}
        </ul>
      </div>
    </SeoPage>
  );
}
