import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/config/site";
import { projects } from "@/content/projects";

/**
 * Sitemap of every public route. `/secret` is intentionally omitted and
 * disallowed in robots.ts because it is an easter-egg room.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes: Array<{
    path: string;
    changeFrequency: "weekly" | "monthly" | "yearly";
    priority: number;
  }> = [
    { path: "/", changeFrequency: "monthly", priority: 1 },
    { path: "/about", changeFrequency: "monthly", priority: 0.9 },
    { path: "/experience", changeFrequency: "monthly", priority: 0.9 },
    { path: "/projects", changeFrequency: "monthly", priority: 0.9 },
    { path: "/skills", changeFrequency: "monthly", priority: 0.8 },
    { path: "/resume", changeFrequency: "monthly", priority: 0.9 },
    { path: "/contact", changeFrequency: "yearly", priority: 0.7 },
    { path: "/help", changeFrequency: "monthly", priority: 0.6 },
    { path: "/my-computer", changeFrequency: "monthly", priority: 0.5 },
    { path: "/control-panel", changeFrequency: "yearly", priority: 0.3 },
    { path: "/notepad", changeFrequency: "yearly", priority: 0.3 },
    { path: "/terminal", changeFrequency: "yearly", priority: 0.4 },
    { path: "/paint", changeFrequency: "yearly", priority: 0.4 },
    { path: "/recycle-bin", changeFrequency: "yearly", priority: 0.2 },
    { path: "/games/minesweeper", changeFrequency: "yearly", priority: 0.4 },
    { path: "/games/snake", changeFrequency: "yearly", priority: 0.4 },
  ];

  return [
    ...staticRoutes.map((route) => ({
      url: absoluteUrl(route.path),
      changeFrequency: route.changeFrequency,
      priority: route.priority,
    })),
    ...projects.map((project) => ({
      url: absoluteUrl(`/projects/${project.slug}`),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
