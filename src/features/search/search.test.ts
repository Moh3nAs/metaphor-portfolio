import { describe, expect, it } from "vitest";
import { projects } from "@/content/projects";
import {
  QUICK_SEARCH_IDS,
  getQuickSearchResults,
  searchContent,
  searchIndex,
} from "@/features/search/search";
import { appMetadata } from "@/os/application-registry/metadata";

describe("Search index", () => {
  it("omits hidden applications so surprises are not spoiled", () => {
    const ids = searchIndex.map((result) => result.id);
    expect(ids).not.toContain("app:secret");
    expect(ids).not.toContain("app:recycle-bin");
    expect(ids).toContain("app:projects");
    expect(searchIndex.every((result) => result.path.startsWith("/"))).toBe(true);
  });

  it("includes every published project, experience entry and skill", () => {
    const ids = new Set(searchIndex.map((result) => result.id));
    for (const project of projects) {
      expect(ids.has(`project:${project.slug}`)).toBe(true);
    }
    expect(searchIndex.some((result) => result.id.startsWith("experience:"))).toBe(true);
    expect(searchIndex.some((result) => result.id.startsWith("skill:"))).toBe(true);
  });

  it("exposes the quick-search links in order", () => {
    const quick = getQuickSearchResults();
    expect(quick.map((result) => result.id)).toEqual(QUICK_SEARCH_IDS);
    for (const result of quick) {
      expect(result.path).toBe(
        appMetadata.find((meta) => meta.id === result.appId)?.defaultRoute,
      );
    }
  });
});

describe("searchContent", () => {
  it("returns nothing for blank or whitespace-only queries", () => {
    expect(searchContent("")).toEqual([]);
    expect(searchContent("   ")).toEqual([]);
  });

  it("matches case-insensitively and ranks title prefixes first", () => {
    const results = searchContent("Notepad");
    expect(results.length).toBeGreaterThan(0);
    expect(results[0]?.id).toBe("app:notepad");
    expect(searchContent("NOTEpad")[0]?.id).toBe("app:notepad");
  });

  it("requires every token to match", () => {
    const results = searchContent("front-end opportunity-xyz");
    expect(results).toEqual([]);
    const projectResults = searchContent("industrial construction");
    expect(projectResults.some((result) => result.id === "project:industrial-construction-platform")).toBe(
      true,
    );
  });

  it("searches custom indexes too", () => {
    const custom = [
      {
        id: "a",
        title: "Alpha",
        description: "first item",
        group: "Test",
        appId: "about" as const,
        path: "/about",
        icon: "about" as const,
      },
      {
        id: "b",
        title: "Beta",
        description: "second item",
        group: "Test",
        appId: "about" as const,
        path: "/about",
        icon: "about" as const,
      },
    ];
    expect(searchContent("alpha", custom).map((result) => result.id)).toEqual(["a"]);
  });

  it("caps results at 24", () => {
    const many = Array.from({ length: 40 }, (_, index) => ({
      id: `item-${index}`,
      title: `Common term ${index}`,
      description: "common description",
      group: "Test",
      appId: "about" as const,
      path: "/about",
      icon: "about" as const,
    }));
    expect(searchContent("common", many)).toHaveLength(24);
  });
});
