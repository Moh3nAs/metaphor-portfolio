import { expect, test } from "@playwright/test";

test.describe("SSR fallback, SEO and response metadata", () => {
  test("server-rendered portfolio pages are readable and scrollable without JavaScript", async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    const page = await context.newPage();

    const aboutResponse = await page.goto("/about");
    expect(aboutResponse?.status()).toBe(200);
    const fallback = page.locator("#seo-fallback");
    await expect(fallback).toBeVisible();
    await expect(fallback.getByRole("heading", { level: 1 })).toHaveText("About Mohsen Aslani");
    await expect(
      fallback.getByRole("navigation", { name: "Portfolio pages" }).getByRole("link", {
        name: "Projects",
      }),
    ).toBeVisible();
    // Without JS the OS shell never takes over, so the document itself scrolls.
    const overflow = await page.evaluate(() => getComputedStyle(document.documentElement).overflow);
    expect(overflow).not.toBe("hidden");

    const resumeResponse = await page.goto("/resume");
    expect(resumeResponse?.status()).toBe(200);
    await expect(page.locator("#seo-fallback h1")).toBeVisible();
    await expect(page.locator("#seo-fallback")).toContainText("Experience");
    await expect(page.locator("#seo-fallback")).toContainText("Education");

    await context.close();
  });

  test("serves sitemap.xml and robots.txt with public routes and the hidden room excluded", async ({
    request,
  }) => {
    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    expect(sitemap.headers()["content-type"]).toMatch(/xml/);
    const sitemapBody = await sitemap.text();
    expect(sitemapBody).toContain("/about<");
    expect(sitemapBody).toContain("/projects/organizational-automation-platform<");
    expect(sitemapBody).toContain("/resume<");
    expect(sitemapBody).not.toContain("/secret");
    expect(sitemapBody).not.toContain("/api/");

    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    const robotsBody = await robots.text();
    expect(robotsBody).toContain("Sitemap:");
    expect(robotsBody).toContain("Disallow: /api/");
    expect(robotsBody).toContain("Disallow: /secret");
    expect(robotsBody).toContain("Allow: /");
  });

  test("each public page has a unique title, description, canonical URL and valid structured data", async ({
    page,
  }) => {
    const routes: Array<{ path: string; title: RegExp }> = [
      { path: "/", title: /Mohsen Aslani/ },
      { path: "/about", title: /About/i },
      { path: "/projects", title: /Projects/i },
      { path: "/resume", title: /Resume/i },
      { path: "/contact", title: /Contact/i },
    ];
    const titles = new Set<string>();

    for (const route of routes) {
      const response = await page.goto(route.path);
      expect(response?.status()).toBe(200);
      const title = await page.title();
      expect(title, `${route.path} title`).toMatch(route.title);
      titles.add(title);

      const description = await page.locator('meta[name="description"]').getAttribute("content");
      expect(description, `${route.path} description`).toBeTruthy();
      expect((description ?? "").length).toBeGreaterThan(40);

      const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
      expect(canonical, `${route.path} canonical`).toBeTruthy();
      expect(new URL(canonical ?? "").pathname).toBe(route.path);

      const ogTitle = await page.locator('meta[property="og:title"]').getAttribute("content");
      expect(ogTitle, `${route.path} og:title`).toBeTruthy();
    }
    expect(titles.size).toBe(routes.length);

    const jsonLdBlocks = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(jsonLdBlocks.length).toBeGreaterThan(0);
    for (const block of jsonLdBlocks) {
      expect(() => JSON.parse(block) as unknown).not.toThrow();
    }

    // The secret room is kept out of search indexes.
    await page.goto("/secret");
    const robotsMeta = await page.locator('meta[name="robots"]').getAttribute("content");
    expect(robotsMeta).toContain("noindex");
  });

  test("security headers are sent with document responses", async ({ request }) => {
    const response = await request.get("/");
    expect(response.status()).toBe(200);
    const headers = response.headers();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"]).toContain("camera=()");
    expect(headers["x-powered-by"]).toBeUndefined();
  });
});
