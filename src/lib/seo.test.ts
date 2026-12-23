import { describe, expect, it } from "vitest";
import { buildPageMetadata, serializeJsonLd } from "@/lib/seo";
import { absoluteUrl, siteConfig } from "@/config/site";

describe("SEO metadata builder", () => {
  it("builds consistent canonical, Open Graph and Twitter metadata", () => {
    const metadata = buildPageMetadata({
      title: "Projects",
      description: "Selected work by Mohsen Aslani.",
      path: "/projects",
    });
    expect(metadata.title).toBe("Projects");
    expect(metadata.description).toBe("Selected work by Mohsen Aslani.");
    expect(metadata.alternates).toEqual({ canonical: "/projects" });
    expect(metadata.robots).toEqual({ index: true, follow: true });
    expect(metadata.openGraph).toMatchObject({
      type: "website",
      url: absoluteUrl("/projects"),
      siteName: siteConfig.shortName,
      title: `Projects | ${siteConfig.shortName}`,
      description: "Selected work by Mohsen Aslani.",
    });
    expect(metadata.twitter).toMatchObject({
      card: "summary_large_image",
      title: `Projects | ${siteConfig.shortName}`,
    });
  });

  it("supports noindex pages and article types", () => {
    const metadata = buildPageMetadata({
      title: "Secret",
      description: "A hidden room.",
      path: "/secret",
      index: false,
      type: "article",
    });
    expect(metadata.robots).toMatchObject({ index: false, follow: true });
    expect(metadata.openGraph).toMatchObject({ type: "article" });
    expect(metadata.openGraph).toHaveProperty("images");
  });

  it("escapes characters that could break out of an inline script", () => {
    const serialized = serializeJsonLd({
      name: "</script><script>alert('x')</script>&",
      separator: "\u2028\u2029",
    });
    expect(serialized).not.toContain("</script>");
    expect(serialized).not.toContain("<");
    expect(serialized).not.toContain(">");
    expect(serialized).not.toContain("&");
    expect(serialized).not.toContain("\u2028");
    expect(serialized).not.toContain("\u2029");
    expect(JSON.parse(serialized)).toEqual({
      name: "</script><script>alert('x')</script>&",
      separator: "\u2028\u2029",
    });
  });
});
