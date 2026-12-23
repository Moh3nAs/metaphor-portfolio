import { experience } from "@/content/experience";
import { projects } from "@/content/projects";
import { skills } from "@/content/skills";
import { appMetadata } from "@/os/application-registry/metadata";
import type { AppId, PixelIconName } from "@/types/app";

export interface SearchResult {
  id: string;
  title: string;
  description: string;
  group: string;
  appId: AppId;
  path: string;
  icon: PixelIconName;
}

/**
 * Static search index built from the same registries and content files that
 * drive the applications. Hidden apps (Secret, Recycle Bin) are intentionally
 * omitted so search cannot spoil surprises.
 */
export const searchIndex: SearchResult[] = [
  ...appMetadata
    .filter((meta) => meta.category !== "hidden")
    .map<SearchResult>((meta) => ({
      id: `app:${meta.id}`,
      title: meta.name,
      description: meta.description,
      group: "Applications",
      appId: meta.id,
      path: meta.defaultRoute,
      icon: meta.icon,
    })),
  ...projects.map<SearchResult>((project) => ({
    id: `project:${project.slug}`,
    title: project.name,
    description: project.tagline,
    group: "Projects",
    appId: "projects",
    path: `/projects/${project.slug}`,
    icon: "projects",
  })),
  ...experience.map<SearchResult>((entry) => ({
    id: `experience:${entry.id}`,
    title: entry.organization,
    description: `${entry.role} — ${entry.summary}`,
    group: "Experience",
    appId: "experience",
    path: "/experience",
    icon: "experience",
  })),
  ...skills.map<SearchResult>((skill) => ({
    id: `skill:${skill.id}`,
    title: skill.name,
    description: skill.description,
    group: "Skills",
    appId: "skills",
    path: "/skills",
    icon: "skills",
  })),
];

export const QUICK_SEARCH_IDS = [
  "app:projects",
  "app:experience",
  "app:skills",
  "app:resume",
  "app:about",
  "app:contact",
];

/**
 * Token-based, case-insensitive search. Every whitespace-separated token must
 * appear in the title, description or group. Title matches rank higher.
 */
export function searchContent(query: string, index: readonly SearchResult[] = searchIndex): SearchResult[] {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];

  const scored: Array<{ result: SearchResult; score: number }> = [];
  for (const result of index) {
    const title = result.title.toLowerCase();
    const haystack = `${title} ${result.description.toLowerCase()} ${result.group.toLowerCase()}`;
    if (!tokens.every((token) => haystack.includes(token))) continue;
    let score = 1;
    for (const token of tokens) {
      if (title === token) score += 6;
      else if (title.startsWith(token)) score += 4;
      else if (title.includes(token)) score += 2;
      else score += 0;
    }
    scored.push({ result, score });
  }

  scored.sort((a, b) => b.score - a.score || a.result.title.localeCompare(b.result.title));
  return scored.slice(0, 24).map((entry) => entry.result);
}

export function getQuickSearchResults(
  index: readonly SearchResult[] = searchIndex,
): SearchResult[] {
  return QUICK_SEARCH_IDS.map((id) => index.find((result) => result.id === id)).filter(
    (result): result is SearchResult => result !== undefined,
  );
}
