"use client";

import {
  Code2,
  Database,
  GitBranch,
  Globe,
  LayoutTemplate,
  ListChecks,
  Palette,
  Plug,
  type LucideIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { skillCategories, skills, type SkillCategoryId, type SkillIcon } from "@/content/skills";

const ICONS: Record<SkillIcon, LucideIcon> = {
  layout: LayoutTemplate,
  code: Code2,
  palette: Palette,
  database: Database,
  "list-checks": ListChecks,
  plug: Plug,
  "git-branch": GitBranch,
  globe: Globe,
};

type CategoryFilter = SkillCategoryId | "all";

/**
 * Skills: technologies and capabilities shown as installed components grouped
 * by category. No invented percentages or proficiency bars — only factual
 * labels such as "Core stack".
 */
export default function SkillsApp() {
  const [filter, setFilter] = useState<CategoryFilter>("all");

  const counts = useMemo(() => {
    const map = new Map<SkillCategoryId, number>();
    for (const skill of skills) map.set(skill.category, (map.get(skill.category) ?? 0) + 1);
    return map;
  }, []);

  const visibleCategories = skillCategories.filter(
    (category) => filter === "all" || category.id === filter,
  );

  return (
    <div className="app-page">
      <div className="app-scroll">
        <header className="app-header">
          <p className="app-header__eyebrow">Skills</p>
          <h1 className="app-header__title">Installed components</h1>
          <p className="app-header__description">
            {skills.length} technologies and capabilities from Mohsen&apos;s resume, grouped by
            what they help build. Labels are factual groupings — there are no made-up percentages.
          </p>
        </header>

        <div className="app-section flex flex-col gap-4 md:flex-row">
          <nav aria-label="Skill categories" className="shrink-0 md:w-56">
            <p className="pb-1.5 font-pixel text-[10px] text-win-muted">CATEGORIES</p>
            <div className="flex flex-wrap gap-1.5 md:flex-col">
              <button
                type="button"
                aria-pressed={filter === "all"}
                onClick={() => setFilter("all")}
                className={`flex items-center justify-between gap-2 px-2.5 py-2 text-start text-xs ${
                  filter === "all"
                    ? "bg-win-accent text-win-accent-text"
                    : "hover:bg-win-light"
                }`}
              >
                <span className="font-bold">All components</span>
                <span className="retro-badge retro-badge--neutral">{skills.length}</span>
              </button>
              {skillCategories.map((category) => {
                const Icon = ICONS[category.icon];
                const isActive = filter === category.id;
                return (
                  <button
                    key={category.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setFilter(category.id)}
                    className={`flex items-center justify-between gap-2 px-2.5 py-2 text-start text-xs ${
                      isActive ? "bg-win-accent text-win-accent-text" : "hover:bg-win-light"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Icon size={15} className="shrink-0" aria-hidden="true" />
                      <span className="font-bold leading-snug">{category.name}</span>
                    </span>
                    <span className="retro-badge retro-badge--neutral">
                      {counts.get(category.id) ?? 0}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>

          <div className="min-w-0 flex-1 space-y-5">
            {visibleCategories.map((category) => {
              const Icon = ICONS[category.icon];
              const categorySkills = skills.filter((skill) => skill.category === category.id);
              return (
                <section key={category.id} aria-labelledby={`skill-category-${category.id}`}>
                  <div className="flex items-start gap-2.5">
                    <span className="retro-icon-btn shrink-0" aria-hidden="true">
                      <Icon size={16} />
                    </span>
                    <div>
                      <h2 id={`skill-category-${category.id}`} className="font-pixel text-sm">
                        {category.name}
                      </h2>
                      <p className="mt-0.5 text-xs leading-relaxed text-win-muted">
                        {category.description}
                      </p>
                    </div>
                  </div>
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                    {categorySkills.map((skill) => (
                      <li key={skill.id} className="app-card flex flex-col gap-1 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <h3 className="text-sm font-bold">{skill.name}</h3>
                          {skill.label ? (
                            <span className="retro-badge">{skill.label}</span>
                          ) : null}
                        </div>
                        <p className="text-xs leading-relaxed text-win-muted">{skill.description}</p>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
