export type SkillCategoryId =
  | "frontend"
  | "languages"
  | "ui"
  | "state"
  | "forms"
  | "apis"
  | "workflow"
  | "other";

export type SkillIcon =
  | "layout"
  | "code"
  | "palette"
  | "database"
  | "list-checks"
  | "plug"
  | "git-branch"
  | "globe";

export interface SkillCategory {
  id: SkillCategoryId;
  name: string;
  description: string;
  icon: SkillIcon;
}

export interface Skill {
  id: string;
  name: string;
  category: SkillCategoryId;
  description: string;
  /** Optional factual label. No percentages or invented proficiency scores. */
  label: string | null;
  icon: SkillIcon;
}

export const skillCategories: SkillCategory[] = [
  {
    id: "frontend",
    name: "Frontend Development",
    description: "Building production interfaces and component-driven applications.",
    icon: "layout",
  },
  {
    id: "languages",
    name: "Programming Languages",
    description: "The languages used day to day for typed, maintainable code.",
    icon: "code",
  },
  {
    id: "ui",
    name: "UI Development",
    description: "Styling, component libraries, and accessible interface structure.",
    icon: "palette",
  },
  {
    id: "state",
    name: "State Management",
    description: "Sharing and organising application state predictably.",
    icon: "database",
  },
  {
    id: "forms",
    name: "Forms & Validation",
    description: "Complex forms with schema-based validation and reliable feedback.",
    icon: "list-checks",
  },
  {
    id: "apis",
    name: "APIs & Integrations",
    description: "Connecting interfaces to services and securing user sessions.",
    icon: "plug",
  },
  {
    id: "workflow",
    name: "Tools & Workflow",
    description: "Collaborating, versioning and delivering in agile teams.",
    icon: "git-branch",
  },
  {
    id: "other",
    name: "Other Technical Skills",
    description: "Additional capabilities that shape how I build products.",
    icon: "globe",
  },
];

/**
 * Skills supplied in the brief. `label` only uses factual groupings such as
 * "Core stack"; it never uses arbitrary percentages.
 */
export const skills: Skill[] = [
  {
    id: "nextjs",
    name: "Next.js",
    category: "frontend",
    description: "App Router, server components, metadata, routing, and performance-minded builds.",
    label: "Core stack",
    icon: "layout",
  },
  {
    id: "react",
    name: "React",
    category: "frontend",
    description: "Component architecture, hooks, context, and accessible interactive interfaces.",
    label: "Core stack",
    icon: "layout",
  },
  {
    id: "tailwind",
    name: "Tailwind CSS",
    category: "ui",
    description: "Utility-first styling with centralised design tokens and responsive layouts.",
    label: "Core stack",
    icon: "palette",
  },
  {
    id: "mui",
    name: "MUI",
    category: "ui",
    description: "Material UI component development and customisation for business applications.",
    label: null,
    icon: "palette",
  },
  {
    id: "html",
    name: "HTML",
    category: "ui",
    description: "Semantic document structure and accessible native controls.",
    label: null,
    icon: "code",
  },
  {
    id: "css",
    name: "CSS",
    category: "ui",
    description: "Layout, responsive design, theming, and reusable visual systems.",
    label: null,
    icon: "palette",
  },
  {
    id: "typescript",
    name: "TypeScript",
    category: "languages",
    description: "Strict typing for application state, public APIs and component contracts.",
    label: "Core stack",
    icon: "code",
  },
  {
    id: "javascript",
    name: "JavaScript",
    category: "languages",
    description: "Modern JavaScript for browser applications and tooling.",
    label: null,
    icon: "code",
  },
  {
    id: "context-api",
    name: "Context API",
    category: "state",
    description: "Scoped React state sharing for themes, sessions, and feature-level data.",
    label: null,
    icon: "database",
  },
  {
    id: "react-hook-form",
    name: "React Hook Form",
    category: "forms",
    description: "Performant form state management for complex data-entry workflows.",
    label: null,
    icon: "list-checks",
  },
  {
    id: "zod",
    name: "Zod",
    category: "forms",
    description: "Schema validation shared across forms, APIs and persisted data.",
    label: null,
    icon: "list-checks",
  },
  {
    id: "yup",
    name: "Yup",
    category: "forms",
    description: "Schema-based form validation in React applications.",
    label: null,
    icon: "list-checks",
  },
  {
    id: "rest-apis",
    name: "REST APIs",
    category: "apis",
    description: "Consuming and integrating HTTP services securely from front-end applications.",
    label: null,
    icon: "plug",
  },
  {
    id: "oauth",
    name: "OAuth 2.0",
    category: "apis",
    description: "Authentication flows and authorized access for organisational platforms.",
    label: null,
    icon: "plug",
  },
  {
    id: "git",
    name: "Git",
    category: "workflow",
    description: "Version control, branching, and collaborative code review workflows.",
    label: null,
    icon: "git-branch",
  },
  {
    id: "jira",
    name: "Jira",
    category: "workflow",
    description: "Tracking work items, sprint planning and team delivery visibility.",
    label: null,
    icon: "git-branch",
  },
  {
    id: "agile",
    name: "Agile / Scrum",
    category: "workflow",
    description: "Iterative delivery and collaboration inside cross-functional teams.",
    label: null,
    icon: "git-branch",
  },
  {
    id: "i18n",
    name: "Internationalization (i18n)",
    category: "other",
    description: "Persian/English localization, RTL/LTR layouts, and locale-aware interfaces.",
    label: null,
    icon: "globe",
  },
  {
    id: "civil-engineering",
    name: "Civil Engineering domain knowledge",
    category: "other",
    description:
      "Consulting engineering background on large-scale infrastructure and construction projects.",
    label: null,
    icon: "globe",
  },
];
