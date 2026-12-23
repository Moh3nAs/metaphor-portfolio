import { describe, expect, it } from "vitest";
import {
  appMetadata,
  getAppMeta,
  getAppMetaByPath,
  getPathname,
  getStartMenuApps,
  isPathForApp,
  normalizeRoute,
} from "@/os/application-registry/metadata";

describe("application registry metadata", () => {
  it("registers unique ids, routes and valid window sizes", () => {
    const ids = appMetadata.map((meta) => meta.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(appMetadata).toHaveLength(16);
    for (const meta of appMetadata) {
      expect(meta.routes.length).toBeGreaterThan(0);
      expect(meta.routes.some((route) => route === meta.defaultRoute || route === `${meta.defaultRoute}/`)).toBe(
        true,
      );
      expect(isPathForApp(meta.id, meta.defaultRoute)).toBe(true);
      expect(meta.minSize.width).toBeLessThanOrEqual(meta.defaultSize.width);
      expect(meta.minSize.height).toBeLessThanOrEqual(meta.defaultSize.height);
      expect(meta.defaultSize.width).toBeLessThanOrEqual(meta.maxSize.width);
      expect(meta.defaultSize.height).toBeLessThanOrEqual(meta.maxSize.height);
      expect(meta.lifecycle).toBe("singleton");
    }
  });

  it("returns metadata or throws for unknown apps", () => {
    expect(getAppMeta("notepad").defaultRoute).toBe("/notepad");
    expect(() => getAppMeta("not-real" as never)).toThrow(/not registered/);
  });

  it("normalises routes consistently", () => {
    expect(normalizeRoute("")).toBe("/");
    expect(normalizeRoute("   ")).toBe("/");
    expect(normalizeRoute("about")).toBe("/about");
    expect(normalizeRoute("/about/")).toBe("/about");
    expect(normalizeRoute("//projects///slug//")).toBe("/projects/slug");
    expect(normalizeRoute("/control-panel/?tab=2#display")).toBe("/control-panel?tab=2#display");
    expect(normalizeRoute("/#top")).toBe("/#top");
    expect(normalizeRoute("/")).toBe("/");
    expect(getPathname("/projects/abc?x=1#top")).toBe("/projects/abc");
    expect(getPathname("/about/")).toBe("/about");
  });

  it("checks whether a path belongs to an application", () => {
    expect(isPathForApp("projects", "/projects")).toBe(true);
    expect(isPathForApp("projects", "/projects/organizational-automation-platform")).toBe(true);
    expect(isPathForApp("projects", "/projects/organizational-automation-platform#features")).toBe(true);
    expect(isPathForApp("about", "/about#approach")).toBe(true);
    expect(isPathForApp("about", "/about-team")).toBe(false);
    expect(isPathForApp("projects", "/projectsx")).toBe(false);
    expect(isPathForApp("secret", "/secret")).toBe(true);
  });

  it("resolves URL paths to their owning application", () => {
    expect(getAppMetaByPath("/")).toBeNull();
    expect(getAppMetaByPath("/projects")).toEqual({ appId: "projects", route: "/projects" });
    expect(getAppMetaByPath("/projects/industrial-construction-platform?tab=1")).toEqual({
      appId: "projects",
      route: "/projects/industrial-construction-platform",
    });
    expect(getAppMetaByPath("/games/snake")).toEqual({ appId: "snake", route: "/games/snake" });
    expect(getAppMetaByPath("/secret")).toEqual({ appId: "secret", route: "/secret" });
    expect(getAppMetaByPath("/recycle-bin")).toEqual({ appId: "recycle-bin", route: "/recycle-bin" });
    expect(getAppMetaByPath("/not-a-real-route")).toBeNull();
    expect(getAppMetaByPath("/games")).toBeNull();
  });

  it("lists only portfolio apps in the Start menu overview", () => {
    const startApps = getStartMenuApps();
    expect(startApps.length).toBeGreaterThan(0);
    for (const meta of startApps) {
      expect(meta.category).toBe("portfolio");
      expect(meta.showInStartMenu).toBe(true);
    }
    expect(startApps.some((meta) => meta.id === "secret")).toBe(false);
    expect(startApps.some((meta) => meta.id === "projects")).toBe(true);
  });
});
