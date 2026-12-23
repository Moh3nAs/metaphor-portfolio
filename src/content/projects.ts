export interface ProjectScreenshot {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export type ProjectStatus = "placeholder" | "published";

export interface Project {
  slug: string;
  name: string;
  status: ProjectStatus;
  tagline: string;
  summary: string;
  /** `null` when the real case-study detail has not been supplied. */
  problem: string | null;
  role: string;
  responsibilities: string[];
  technologies: string[];
  technologiesNote: string | null;
  features: string[];
  challenges: string | null;
  solutions: string | null;
  screenshots: ProjectScreenshot[];
  demoUrl: string | null;
  sourceUrl: string | null;
  placeholderNote: string | null;
}

/**
 * Draft case studies built only from the facts in the supplied brief.
 * They are explicitly marked as placeholders: no client metrics, demo URLs or
 * screenshots have been invented. Replace them with real case studies when
 * the details are available.
 */
export const projects: Project[] = [
  {
    slug: "organizational-automation-platform",
    name: "Organizational Automation Platform",
    status: "placeholder",
    tagline: "A large, bilingual workflow platform rebuilt around reusable front-end building blocks.",
    summary:
      "Placeholder case study based on the Bahman Gostar experience. It covers a platform rebuild with 100+ reusable components/modules, 100+ complex forms, Persian/English localization, OAuth 2.0, and core modules for correspondence, calendar and notifications.",
    problem: null,
    role: "Front-End Developer at Bahman Gostar",
    responsibilities: [
      "Contributed to rebuilding a large organizational automation platform.",
      "Built more than 100 reusable components or modules.",
      "Built more than 100 complex forms.",
      "Implemented Persian and English localization.",
      "Integrated OAuth 2.0 authentication.",
      "Developed correspondence, calendar, and notification modules.",
    ],
    technologies: ["i18n (Persian/English)", "OAuth 2.0"],
    technologiesNote:
      "Only technologies explicitly named in the brief for this work are listed. Add the confirmed role-specific stack.",
    features: [
      "Reusable component and module library (100+).",
      "Complex data-entry forms (100+).",
      "Persian/English localization.",
      "OAuth 2.0 authentication.",
      "Correspondence module.",
      "Calendar module.",
      "Notifications module.",
    ],
    challenges: null,
    solutions: null,
    screenshots: [],
    demoUrl: null,
    sourceUrl: null,
    placeholderNote:
      "Placeholder: project title, screenshots, demo/source links, measurable outcomes, challenges and solutions still need to be supplied and verified.",
  },
  {
    slug: "industrial-construction-platform",
    name: "Industrial Construction Platform",
    status: "placeholder",
    tagline: "An independent front-end build for configuring, pricing and tracking industrial structures.",
    summary:
      "Placeholder case study based on the industrial platform experience. The platform combines 3D model interaction, material and weight selection, construction recommendations, parametric pricing, order tracking and production reports.",
    problem: null,
    role: "Front-End Developer — independently developed the platform",
    responsibilities: [
      "Independently developed the front end of the platform.",
      "Implemented 3D model interaction.",
      "Built material and weight selection flows.",
      "Implemented intelligent construction recommendations.",
      "Implemented parametric pricing.",
      "Built order tracking and production reports.",
    ],
    technologies: [],
    technologiesNote: "The supplied brief does not specify the stack used for this platform.",
    features: [
      "3D model interaction.",
      "Material and weight selection.",
      "Intelligent construction recommendations.",
      "Parametric pricing.",
      "Order tracking.",
      "Production reports.",
    ],
    challenges: null,
    solutions: null,
    screenshots: [],
    demoUrl: null,
    sourceUrl: null,
    placeholderNote:
      "Placeholder: organization name, stack, screenshots, live demo, source link, measurable outcomes, challenges and solutions still need to be supplied and verified.",
  },
];

export function getProjectBySlug(slug: string): Project | undefined {
  return projects.find((project) => project.slug === slug);
}
