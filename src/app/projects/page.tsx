import type { Metadata } from "next";
import Link from "next/link";
import { SeoPage } from "@/components/seo/SeoPage";
import { projects } from "@/content/projects";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Projects",
  description:
    "My project case studies: an organizational automation platform rebuilt with 100+ reusable components and a bilingual industrial construction platform.",
  path: "/projects",
});

export default function ProjectsPage() {
  return (
    <SeoPage>
      <h1>Projects</h1>
      <p className="max-w-[72ch]">
        Case studies from my work. The organizational automation platform has not been publicly
        released, so it has no public demo or source links. The Fabrinow website and the panel I
        designed are linked from the Fabrinow case study.
      </p>

      {projects.map((project) => (
        <article key={project.slug} className="seo-card">
          <h2>
            <Link href={`/projects/${project.slug}`}>{project.name}</Link>
          </h2>
          <p className="text-xs font-bold">{project.role}</p>
          <p className="mt-2">{project.summary}</p>
          <p className="mt-2">
            <Link href={`/projects/${project.slug}`}>Read the case study</Link>
          </p>
        </article>
      ))}
    </SeoPage>
  );
}
