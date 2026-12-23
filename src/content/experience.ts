export interface ExperienceEntry {
  id: string;
  organization: string;
  role: string;
  /** `null` when the period was not supplied in the source brief. */
  period: string | null;
  summary: string;
  highlights: string[];
  technologies: string[];
  techNote: string | null;
  placeholderFields: string[];
}

/**
 * Professional experience transcribed from the supplied brief.
 * Company names, dates and role-specific stacks that were not supplied are
 * intentionally marked as placeholders instead of being invented.
 */
export const experience: ExperienceEntry[] = [
  {
    id: "bahman-gostar",
    organization: "Bahman Gostar",
    role: "Front-End Developer",
    period: null,
    summary:
      "Rebuilt a large organizational automation platform with a reusable component system, complex forms and bilingual support.",
    highlights: [
      "Rebuilt a large organizational automation platform.",
      "Built more than 100 reusable components or modules and more than 100 complex forms.",
      "Implemented Persian and English localization across the platform.",
      "Integrated OAuth 2.0 authentication.",
      "Developed core system modules for correspondence, calendar, and notifications.",
    ],
    technologies: ["i18n (Persian/English)", "OAuth 2.0"],
    techNote:
      "The supplied brief lists the primary stack separately (Next.js, React, TypeScript and related tools). Role-specific tools should be confirmed before publishing.",
    placeholderFields: ["period"],
  },
  {
    id: "industrial-construction-platform",
    organization: "Industrial construction platform",
    role: "Front-End Developer",
    period: null,
    summary:
      "Independently developed an industrial construction platform that connects 3D models, material selection, recommendations and pricing.",
    highlights: [
      "Independently developed the platform end to end on the front end.",
      "Enabled interaction with 3D models.",
      "Built material and weight selection workflows.",
      "Implemented intelligent construction recommendations.",
      "Implemented parametric pricing.",
      "Built order tracking and production reports.",
    ],
    technologies: [],
    techNote:
      "The supplied brief does not name the organization or its front-end stack. Add both once confirmed.",
    placeholderFields: ["organizationName", "period", "technologies"],
  },
  {
    id: "civil-engineering-background",
    organization: "Civil Engineering & Consulting",
    role: "Engineering background",
    period: null,
    summary:
      "Civil Engineering background with consulting engineering experience on large-scale infrastructure and construction projects.",
    highlights: [
      "Consulting engineering experience.",
      "Worked on large-scale infrastructure and construction projects.",
      "Hold a Master's degree in Civil Engineering.",
    ],
    technologies: [],
    techNote: "Companies, roles, dates and project names for this background were not supplied.",
    placeholderFields: ["organizationName", "period", "roleTitle"],
  },
];
