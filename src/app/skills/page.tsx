import type { Metadata } from "next";
import Link from "next/link";
import { SeoPage } from "@/components/seo/SeoPage";
import { getSkillsByCategory } from "@/content/resume";
import { skills } from "@/content/skills";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Skills",
  description:
    "Mohsen Aslani's technical skills: Next.js, React, TypeScript, Tailwind CSS, MUI, React Hook Form, Zod, REST APIs, OAuth 2.0, internationalization, Git, Jira and Agile/Scrum.",
  path: "/skills",
});

export default function SkillsPage() {
  const groups = getSkillsByCategory();
  return (
    <SeoPage>
      <h1>Skills</h1>
      <p className="max-w-[72ch]">
        {skills.length} technologies and capabilities grouped by category. Labels such as
        &ldquo;Core stack&rdquo; are factual groupings; no arbitrary proficiency percentages are
        shown.
      </p>

      {groups.map(({ category, skills: categorySkills }) => (
        <section key={category.id} className="seo-card">
          <h2>{category.name}</h2>
          <p className="text-xs">{category.description}</p>
          <ul>
            {categorySkills.map((skill) => (
              <li key={skill.id}>
                <strong>{skill.name}</strong>
                {skill.label ? ` (${skill.label})` : ""} — {skill.description}
              </li>
            ))}
          </ul>
        </section>
      ))}

      <p className="mt-4">
        See how these skills are applied in <Link href="/experience">Experience</Link> and{" "}
        <Link href="/projects">Projects</Link>.
      </p>
    </SeoPage>
  );
}
