import { education, languages } from "@/content/education";
import { experience } from "@/content/experience";
import { profile } from "@/content/profile";
import { skillCategories, skills } from "@/content/skills";

/**
 * Downloadable resume asset. The PDF is generated from the same content as the
 * Resume app and the print-optimised /resume page.
 */
export const resumeAsset = {
  href: "/resume/mohsen-aslani-resume.pdf",
  downloadName: "Mohsen-Aslani-Resume.pdf",
} as const;

export function getSkillsByCategory() {
  return skillCategories.map((category) => ({
    category,
    skills: skills.filter((skill) => skill.category === category.id),
  }));
}

export const resumeData = {
  profile,
  summary: profile.shortBio,
  experience: experience.map((entry) => ({
    id: entry.id,
    organization: entry.organization,
    role: entry.role,
    period: entry.period,
    highlights: entry.highlights,
    technologies: entry.technologies,
  })),
  education,
  languages,
  skillGroups: getSkillsByCategory().map((group) => ({
    category: group.category.name,
    skills: group.skills.map((skill) => skill.name),
  })),
} as const;
