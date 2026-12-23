"use client";

import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  ImageOff,
  Info,
  Lightbulb,
  ListChecks,
  Puzzle,
  Target,
  UserRound,
} from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { FileExplorer, type ExplorerItem } from "@/components/file-explorer/FileExplorer";
import { RetroButton } from "@/components/ui/RetroControls";
import { getProjectBySlug, projects, type Project } from "@/content/projects";
import { getPathname } from "@/os/application-registry/metadata";
import { useAppRuntime } from "@/os/runtime/AppRuntimeContext";

function PlaceholderBox({ label, children }: { label: string; children: string }) {
  return (
    <div className="border border-dashed border-win-shadow bg-win-field p-3 text-sm">
      <p className="mb-1 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-win-muted">
        <span className="retro-badge retro-badge--warning">Placeholder</span>
        {label}
      </p>
      <p className="leading-relaxed text-win-text">{children}</p>
    </div>
  );
}

function ProjectsList() {
  const runtime = useAppRuntime();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const items: ExplorerItem[] = projects.map((project) => ({
    id: project.slug,
    name: project.name,
    description: project.tagline,
    icon: "projects",
    kind: "folder",
    meta: "Draft case study",
    badge: "DRAFT",
  }));

  const handleOpen = (item: ExplorerItem) => {
    runtime.navigate(`/projects/${item.id}`);
  };

  return (
    <div className="app-page h-full">
      <FileExplorer
        items={items}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onOpen={handleOpen}
        address={["My Computer", "Projects"]}
        ariaLabel="Project case studies"
        statusHint={`${projects.length} project folders — open one to read its case study`}
        sidebar={
          <div className="space-y-3">
            <div>
              <p className="font-pixel text-[10px]">PROJECTS</p>
              <p className="mt-1 text-win-muted">Case-study folders</p>
            </div>
            <p className="text-[11px] leading-relaxed text-win-muted">
              Each folder opens a detailed viewer. Select a folder and choose Open, or double-click
              it.
            </p>
            <div className="border border-dashed border-win-shadow p-2 text-[11px] leading-relaxed">
              <span className="retro-badge retro-badge--warning mb-1.5">Draft</span>
              <p>
                Both case studies are marked as placeholders. Real screenshots, links, metrics and
                challenges still need to be supplied and verified.
              </p>
            </div>
          </div>
        }
      />
    </div>
  );
}

function ProjectDetail({ project }: { project: Project }) {
  const runtime = useAppRuntime();
  const otherProjects = projects.filter((entry) => entry.slug !== project.slug);
  const isPlaceholder = project.status === "placeholder";

  return (
    <div className="app-page">
      <div className="app-scroll">
        <header className="app-header">
          <p className="app-header__eyebrow">
            Project case study {isPlaceholder ? "· Draft placeholder" : ""}
          </p>
          <h1 className="app-header__title">{project.name}</h1>
          <p className="app-header__description">{project.tagline}</p>
        </header>

        <div className="app-section">
          <RetroButton compact onClick={() => runtime.navigate("/projects")}>
            <ArrowLeft size={14} aria-hidden="true" />
            All projects
          </RetroButton>
        </div>

        <div className="app-section space-y-4">
          {project.placeholderNote ? (
            <div className="flex gap-2.5 border-2 border-dashed border-win-shadow bg-win-field p-3 text-sm">
              <AlertTriangle
                size={18}
                className="mt-0.5 shrink-0"
                style={{ color: "var(--warning)" }}
                aria-hidden="true"
              />
              <div>
                <p className="retro-badge retro-badge--warning mb-1.5">Draft case study</p>
                <p className="leading-relaxed">{project.placeholderNote}</p>
              </div>
            </div>
          ) : null}

          <section className="app-card" aria-labelledby="project-summary-heading">
            <h2 id="project-summary-heading" className="font-pixel text-sm">
              SUMMARY
            </h2>
            <p className="mt-2 max-w-[75ch] text-sm leading-relaxed">{project.summary}</p>
            <p className="mt-3 flex items-start gap-2 text-sm">
              <UserRound size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                <strong>Role:</strong> {project.role}
              </span>
            </p>
          </section>

          <div className="grid gap-4 md:grid-cols-2">
            <section className="app-card" aria-labelledby="project-problem-heading">
              <h2 id="project-problem-heading" className="flex items-center gap-2 font-pixel text-sm">
                <Target size={14} aria-hidden="true" />
                PROBLEM
              </h2>
              <div className="mt-2">
                {project.problem ? (
                  <p className="text-sm leading-relaxed">{project.problem}</p>
                ) : (
                  <PlaceholderBox label="Problem statement not supplied">
                    The real problem statement has not been provided yet. Add it to this project in
                    src/content/projects.ts before publishing.
                  </PlaceholderBox>
                )}
              </div>
            </section>

            <section className="app-card" aria-labelledby="project-tech-heading">
              <h2 id="project-tech-heading" className="flex items-center gap-2 font-pixel text-sm">
                <Puzzle size={14} aria-hidden="true" />
                TECHNOLOGIES
              </h2>
              {project.technologies.length > 0 ? (
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {project.technologies.map((technology) => (
                    <li key={technology} className="retro-tag">
                      {technology}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-win-muted">None specified in the supplied brief.</p>
              )}
              {project.technologiesNote ? (
                <p className="mt-2 flex gap-2 text-xs leading-relaxed text-win-muted">
                  <Info size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{project.technologiesNote}</span>
                </p>
              ) : null}
            </section>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <section className="app-card" aria-labelledby="project-responsibilities-heading">
              <h2
                id="project-responsibilities-heading"
                className="flex items-center gap-2 font-pixel text-sm"
              >
                <ListChecks size={14} aria-hidden="true" />
                RESPONSIBILITIES
              </h2>
              <ul className="mt-2 space-y-1.5 text-sm">
                {project.responsibilities.map((responsibility) => (
                  <li key={responsibility} className="flex gap-2">
                    <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 bg-win-text" />
                    <span className="leading-relaxed">{responsibility}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="app-card" aria-labelledby="project-features-heading">
              <h2
                id="project-features-heading"
                className="flex items-center gap-2 font-pixel text-sm"
              >
                <CheckCircle2 size={14} aria-hidden="true" />
                FEATURES BUILT
              </h2>
              <ul className="mt-2 space-y-1.5 text-sm">
                {project.features.map((feature) => (
                  <li key={feature} className="flex gap-2">
                    <CheckCircle2
                      size={15}
                      className="mt-0.5 shrink-0"
                      style={{ color: "var(--success)" }}
                      aria-hidden="true"
                    />
                    <span className="leading-relaxed">{feature}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <section className="app-card" aria-labelledby="project-challenges-heading">
              <h2
                id="project-challenges-heading"
                className="flex items-center gap-2 font-pixel text-sm"
              >
                <Lightbulb size={14} aria-hidden="true" />
                CHALLENGES
              </h2>
              <div className="mt-2">
                {project.challenges ? (
                  <p className="text-sm leading-relaxed">{project.challenges}</p>
                ) : (
                  <PlaceholderBox label="Challenges not supplied">
                    Specific challenges and constraints for this project have not been documented
                    yet. Add them once they are confirmed.
                  </PlaceholderBox>
                )}
              </div>
            </section>

            <section className="app-card" aria-labelledby="project-solutions-heading">
              <h2
                id="project-solutions-heading"
                className="flex items-center gap-2 font-pixel text-sm"
              >
                <Lightbulb size={14} aria-hidden="true" />
                SOLUTIONS &amp; OUTCOMES
              </h2>
              <div className="mt-2">
                {project.solutions ? (
                  <p className="text-sm leading-relaxed">{project.solutions}</p>
                ) : (
                  <PlaceholderBox label="Solutions and outcomes not supplied">
                    No solutions, measurable outcomes or metrics have been invented. Add verified
                    details when available.
                  </PlaceholderBox>
                )}
              </div>
            </section>
          </div>

          <section className="app-card" aria-labelledby="project-media-heading">
            <h2 id="project-media-heading" className="flex items-center gap-2 font-pixel text-sm">
              <ImageOff size={14} aria-hidden="true" />
              SCREENSHOTS
            </h2>
            {project.screenshots.length > 0 ? (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {project.screenshots.map((screenshot) => (
                  <figure key={screenshot.src} className="bevel-field bg-win-field p-2">
                    <Image
                      src={screenshot.src}
                      alt={screenshot.alt}
                      width={screenshot.width}
                      height={screenshot.height}
                      unoptimized
                      className="pixelated h-auto w-full"
                    />
                    <figcaption className="mt-1 text-xs text-win-muted">{screenshot.alt}</figcaption>
                  </figure>
                ))}
              </div>
            ) : (
              <div className="mt-2">
                <PlaceholderBox label="No screenshots supplied">
                  Real screenshots of this project are not available yet, so none are shown. Add
                  verified images to the project entry in src/content/projects.ts.
                </PlaceholderBox>
              </div>
            )}
          </section>

          <section className="app-card" aria-labelledby="project-links-heading">
            <h2 id="project-links-heading" className="font-pixel text-sm">
              LINKS
            </h2>
            <ul className="mt-2 space-y-1.5 text-sm">
              <li className="flex flex-wrap items-center gap-2">
                <strong>Live demo:</strong>
                {project.demoUrl ? (
                  <a
                    className="retro-link inline-flex items-center gap-1"
                    href={project.demoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {project.demoUrl}
                    <ExternalLink size={12} aria-hidden="true" />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                ) : (
                  <span className="text-win-muted">Not available yet</span>
                )}
              </li>
              <li className="flex flex-wrap items-center gap-2">
                <strong>Source code:</strong>
                {project.sourceUrl ? (
                  <a
                    className="retro-link inline-flex items-center gap-1"
                    href={project.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {project.sourceUrl}
                    <ExternalLink size={12} aria-hidden="true" />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                ) : (
                  <span className="text-win-muted">Not available yet</span>
                )}
              </li>
            </ul>
          </section>

          {otherProjects.length > 0 ? (
            <nav aria-label="More projects" className="flex flex-wrap gap-2 pt-1">
              {otherProjects.map((other) => (
                <RetroButton
                  key={other.slug}
                  onClick={() => runtime.navigate(`/projects/${other.slug}`)}
                >
                  Next: {other.name}
                </RetroButton>
              ))}
            </nav>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ProjectNotFound({ slug }: { slug: string }) {
  const runtime = useAppRuntime();
  return (
    <div className="app-page">
      <div className="app-scroll">
        <header className="app-header">
          <p className="app-header__eyebrow">Projects</p>
          <h1 className="app-header__title">Case study not found</h1>
        </header>
        <div className="app-section max-w-xl space-y-3 text-sm">
          <p>
            There is no project with the slug{" "}
            <code className="break-all font-mono">{slug}</code>.
          </p>
          <p className="text-win-muted">
            The project may have been renamed or removed. Browse the available case studies
            instead.
          </p>
          <RetroButton onClick={() => runtime.navigate("/projects")}>
            <ArrowLeft size={14} aria-hidden="true" />
            Back to all projects
          </RetroButton>
        </div>
      </div>
    </div>
  );
}

/** Projects: folder-style list plus a URL-addressable detail viewer. */
export default function ProjectsApp() {
  const runtime = useAppRuntime();
  const pathname = getPathname(runtime.currentPath);

  if (pathname === "/projects") {
    return <ProjectsList />;
  }

  if (pathname.startsWith("/projects/")) {
    const rawSlug = pathname.slice("/projects/".length);
    let slug = rawSlug;
    try {
      slug = decodeURIComponent(rawSlug);
    } catch {
      // Malformed percent-encoding: fall back to the raw segment so lookup fails cleanly.
    }
    const project = getProjectBySlug(slug);
    if (!project) return <ProjectNotFound slug={rawSlug} />;
    return <ProjectDetail project={project} />;
  }

  return <ProjectsList />;
}
