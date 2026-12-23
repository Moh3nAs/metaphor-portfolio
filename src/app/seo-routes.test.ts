import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { absoluteUrl } from "@/config/site";
import { projects } from "@/content/projects";

describe("robots.txt", () => {
  it("allows the site, blocks the API and the secret room, and points at the sitemap", () => {
    const result = robots();
    const rules = Array.isArray(result.rules) ? result.rules : [result.rules];
    expect(rules).toHaveLength(1);
    expect(rules[0]?.allow).toBe("/");
    expect(rules[0]?.disallow).toEqual(["/api/", "/secret"]);
    expect(result.sitemap).toBe(absoluteUrl("/sitemap.xml"));
  });
});

describe("sitemap.xml", () => {
  it("lists every public route and project exactly once without the secret room", () => {
    const entries = sitemap();
    const urls = entries.map((entry) => entry.url);
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls).not.toContain(absoluteUrl("/secret"));
    expect(urls).toContain(absoluteUrl("/"));
    expect(urls).toContain(absoluteUrl("/resume"));
    for (const project of projects) {
      expect(urls).toContain(absoluteUrl(`/projects/${project.slug}`));
    }
    expect(urls.some((url) => url.includes("/api/"))).toBe(false);
  });
});
