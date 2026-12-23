import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SeoPage } from "@/components/seo/SeoPage";
import { getProjectBySlug, projects } from "@/content/projects";
import { buildPageMetadata } from "@/lib/seo";

interface ProjectPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams(): Array<{ slug: string }> {
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) {
    return buildPageMetadata({
      title: "Project not found",
      description: "The requested project case study could not be found.",
      path: `/projects/${slug}`,
      index: false,
    });
  }
  return buildPageMetadata({
    title: `${project.name} — Case Study`,
    description: project.tagline,
    path: `/projects/${project.slug}`,
    type: "article",
  });
}

export default async function ProjectDetailPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) notFound();

  return (
    <SeoPage>
      <p className="text-xs font-bold uppercase">
        <Link href="/projects">Projects</Link> / {project.name}
      </p>
      <h1>{project.name}</h1>
      <p className="text-sm font-bold">
        {project.role} · {project.status === "placeholder" ? "Draft case study" : "Published"}
      </p>
      <p className="mt-3 max-w-[72ch] text-base">{project.tagline}</p>
      <p className="mt-3 max-w-[72ch]">{project.summary}</p>

      {project.placeholderNote ? (
        <div className="seo-card">
          <p className="text-sm">
            <strong>Status:</strong> {project.placeholderNote}
          </p>
        </div>
      ) : null}

      <div className="seo-card">
        <h2>Problem</h2>
        <p>{project.problem ?? "Not supplied yet (placeholder)."}</p>
        <h2>Responsibilities</h2>
        <ul>
          {project.responsibilities.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <h2>Features</h2>
        <ul>
          {project.features.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      <div className="seo-card">
        <h2>Technologies</h2>
        <p>
          {project.technologies.length > 0
            ? project.technologies.join(", ")
            : "No technologies have been confirmed for this project yet."}
        </p>
        {project.technologiesNote ? <p className="text-xs">{project.technologiesNote}</p> : null}
        <h2>Challenges &amp; solutions</h2>
        <p>
          <strong>Challenge:</strong> {project.challenges ?? "Not supplied yet (placeholder)."}
        </p>
        <p>
          <strong>Solution:</strong> {project.solutions ?? "Not supplied yet (placeholder)."}
        </p>
        <h2>Links</h2>
        <p>
          {project.demoUrl || project.sourceUrl
            ? "Project links are listed in the Projects app."
            : "No live demo or public source link has been supplied yet."}
        </p>
      </div>

      <p className="mt-4">
        <Link href="/projects">Back to all projects</Link> · <Link href="/contact">Contact Mohsen</Link>
      </p>
    </SeoPage>
  );
}
