import type { Metadata } from "next";
import Link from "next/link";
import { SeoPage } from "@/components/seo/SeoPage";
import { projects } from "@/content/projects";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Projects",
  description:
    "Project case studies by Mohsen Aslani: an organizational automation platform rebuilt with 100+ reusable components and a bilingual industrial construction platform.",
  path: "/projects",
});

export default function ProjectsPage() {
  return (
    <SeoPage>
      <h1>Projects</h1>
      <p className="max-w-[72ch]">
        Case studies based only on the facts supplied in Mohsen&apos;s brief. Both are marked as
        drafts: screenshots, demo links, measurable outcomes and challenges have not been invented.
      </p>

      {projects.map((project) => (
        <article key={project.slug} className="seo-card">
          <h2>
            <Link href={`/projects/${project.slug}`}>{project.name}</Link>
          </h2>
          <p className="text-xs font-bold">
            {project.role} · {project.status === "placeholder" ? "Draft case study" : "Published"}
          </p>
          <p className="mt-2">{project.summary}</p>
          <p className="mt-2">
            <Link href={`/projects/${project.slug}`}>Read the case study</Link>
          </p>
        </article>
      ))}
    </SeoPage>
  );
}
