import { describe, expect, it } from "vitest";
import { contactChannels } from "@/content/contact";
import { education } from "@/content/education";
import { experience } from "@/content/experience";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";
import { resumeData } from "@/content/resume";

describe("Portfolio content", () => {
  it("publishes complete contact channels with valid links", () => {
    expect(contactChannels.map((channel) => channel.id)).toEqual([
      "email",
      "phone",
      "location",
      "linkedin",
      "github",
    ]);
    for (const channel of contactChannels) {
      expect(channel.value.trim().length).toBeGreaterThan(0);
    }
    expect(contactChannels.find((channel) => channel.id === "email")?.href).toBe(
      "mailto:mohsen.aslani7@gmail.com",
    );
    expect(contactChannels.find((channel) => channel.id === "phone")?.href).toBe(
      "tel:+989127128516",
    );
    expect(contactChannels.find((channel) => channel.id === "location")?.href).toBeNull();
    for (const channel of contactChannels) {
      if (channel.href?.startsWith("https://")) {
        expect(channel.external).toBe(true);
        expect(channel.href).toMatch(/^https:\/\//);
      }
    }
  });

  it("has complete profile, experience and education data without placeholder text", () => {
    expect(profile.location).toBe("Tehran, Iran");
    expect(profile.personalInterests.length).toBeGreaterThan(0);
    for (const entry of experience) {
      expect(entry.organization).not.toMatch(/placeholder/i);
      expect(entry.period).not.toMatch(/not provided|placeholder/i);
      expect(entry.technologies.length).toBeGreaterThan(0);
    }
    for (const entry of education) {
      expect(entry.institution).not.toMatch(/not provided|placeholder/i);
      expect(entry.period).not.toMatch(/not provided|placeholder/i);
    }
    expect(resumeData.experience.map((entry) => entry.period)).toEqual(
      experience.map((entry) => entry.period),
    );
  });

  it("lists only real public links and explains missing media honestly", () => {
    expect(projects.length).toBeGreaterThan(0);
    for (const project of projects) {
      expect(project.summary.trim().length).toBeGreaterThan(0);
      expect(project.problem.trim().length).toBeGreaterThan(0);
      expect(project.challenges.trim().length).toBeGreaterThan(0);
      expect(project.solutions.trim().length).toBeGreaterThan(0);
      expect(project.technologies.length).toBeGreaterThan(0);
      expect(project.screenshots).toEqual([]);
      if (project.links.length === 0) {
        expect(project.linksNote).toMatch(/not been publicly released/i);
      } else {
        expect(project.linksNote).toBeNull();
        for (const link of project.links) {
          expect(link.label.trim().length).toBeGreaterThan(0);
          expect(link.href).toMatch(/^https:\/\//);
        }
      }
    }
    const fabrinow = projects.find((project) => project.slug === "industrial-construction-platform");
    expect(fabrinow?.summary).toMatch(/Fabrinow/);
    expect(fabrinow?.links).toEqual([
      { label: "Fabrinow website", href: "https://fabrinow.com/" },
      { label: "Fabrinow panel I designed", href: "https://app.fabrinow.com/" },
    ]);
  });
});
