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
      <p className="text-sm font-bold">{project.role}</p>
      <p className="mt-3 max-w-[72ch] text-base">{project.tagline}</p>
      <p className="mt-3 max-w-[72ch]">{project.summary}</p>

      <div className="seo-card">
        <h2>Problem</h2>
        <p>{project.problem}</p>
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
        <p>{project.technologies.join(", ")}</p>
        <h2>Challenges &amp; solutions</h2>
        <p>
          <strong>Challenge:</strong> {project.challenges}
        </p>
        <p>
          <strong>Solution:</strong> {project.solutions}
        </p>
        <h2>Screenshots</h2>
        <p>{project.screenshotsNote ?? "No screenshots are available for this project."}</p>
        <h2>Links</h2>
        {project.links.length > 0 ? (
          <ul>
            {project.links.map((link) => (
              <li key={link.href}>
                <a href={link.href} target="_blank" rel="noopener noreferrer">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p>
            {project.linksNote ?? "No public demo or source link is available."}
          </p>
        )}
      </div>

      <p className="mt-4">
        <Link href="/projects">Back to all projects</Link> — <Link href="/contact">Contact me</Link>
      </p>
    </SeoPage>
  );
}
