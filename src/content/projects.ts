export interface ProjectScreenshot {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface ProjectLink {
  label: string;
  href: string;
}

export interface Project {
  slug: string;
  name: string;
  tagline: string;
  summary: string;
  problem: string;
  role: string;
  responsibilities: string[];
  technologies: string[];
  features: string[];
  challenges: string;
  solutions: string;
  screenshots: ProjectScreenshot[];
  /** Explains why no screenshots are shown when `screenshots` is empty (e.g. an unreleased product). */
  screenshotsNote: string | null;
  /** Public links supplied for the project (empty when nothing is public). */
  links: ProjectLink[];
  /** Explains why links are absent when `links` is empty. */
  linksNote: string | null;
}

/**
 * Case studies based on Mohsen's resume and details he supplied for the
 * portfolio. Only real public links are listed; no screenshots are invented
 * and the notes below explain their absence.
 */
export const projects: Project[] = [
  {
    slug: "organizational-automation-platform",
    name: "Organizational Automation Platform",
    tagline:
      "Version 8 of a large, bilingual organizational automation platform, rebuilt around reusable components.",
    summary:
      "Rebuilt version 8 of the organizational automation platform at Faragostar from scratch with Next.js, TypeScript and MUI for a client at Bank Melli scale serving tens of thousands of users. The rebuild replaced full-page reloads with seamless navigation and delivered more than 100 reusable components, nearly 100 complex forms, full Persian/English RTL/LTR support, OAuth 2.0 authentication, and core modules for correspondence, calendar and announcements.",
    problem:
      "Version 7 of the platform relied on full-page reloads, which interrupted navigation for a client at Bank Melli scale with tens of thousands of users. Version 8 had to be rebuilt from scratch without a ready-made design, modernizing the UI/UX and replacing inefficient workflows while supporting nearly 100 complex forms and bilingual Persian/English use.",
    role: "Front-End Developer at Faragostar",
    responsibilities: [
      "Rebuilt version 8 of the platform from scratch with Next.js, TypeScript and MUI.",
      "Replaced full-page reloads with seamless navigation, improving the experience over version 7.",
      "Designed modular, reusable base components used across more than 100 components.",
      "Implemented nearly 100 complex forms with React Hook Form and migrated validation from Yup to Zod.",
      "Implemented core modules including correspondence, calendar and announcements.",
      "Implemented bilingual Persian/English support with full RTL/LTR and OAuth 2.0 authentication.",
      "Proactively improved UI/UX and revised inefficient workflows based on current standards, without a ready-made design.",
      "Designed and applied 15 specialized GitHub Copilot agents to accelerate the development cycle while retaining full ownership of architecture, business logic and output quality control.",
    ],
    technologies: [
      "Next.js",
      "TypeScript",
      "MUI",
      "React Hook Form",
      "Zod",
      "Yup",
      "OAuth 2.0",
      "i18n (Persian/English)",
      "GitHub Copilot",
    ],
    features: [
      "Reusable base component system used across more than 100 components.",
      "Nearly 100 complex forms with React Hook Form and Zod validation.",
      "Seamless navigation without full-page reloads.",
      "Bilingual Persian/English interface with full RTL/LTR support.",
      "OAuth 2.0 authentication.",
      "Correspondence, calendar and announcements modules.",
      "AI-assisted development workflow built on 15 specialized GitHub Copilot agents.",
    ],
    challenges:
      "Rebuilding a platform used by tens of thousands of users from scratch without a ready-made design; replacing full-page reloads with seamless navigation; supporting nearly 100 complex forms; migrating validation from Yup to Zod; and delivering full Persian/English RTL/LTR support with OAuth 2.0 authentication.",
    solutions:
      "Version 8 was rebuilt with Next.js, TypeScript and MUI around modular reusable components used across more than 100 components. Complex forms moved to React Hook Form with Zod validation, full-page reloads were eliminated, and Persian/English support was implemented with full RTL/LTR and OAuth 2.0. Fifteen specialized GitHub Copilot agents were set up to speed up the development cycle while keeping full ownership of architecture, business logic and output quality control.",
    screenshots: [],
    screenshotsNote:
      "The product has not been publicly released yet, so no screenshots are available.",
    links: [],
    linksNote:
      "This is a private client product that has not been publicly released, so there is no public demo or source code.",
  },
  {
    slug: "industrial-construction-platform",
    name: "Industrial Construction Platform",
    tagline:
      "A from-scratch industrial construction platform with 3D model interaction, parametric pricing and a complete order workflow.",
    summary:
      "Built from scratch at Fabrinow as the sole developer with Next.js and Tailwind CSS. The platform includes customer and manufacturer panels and connects 3D model interaction, material and weight selection, intelligent construction-method recommendations and parametric pricing with a complete order workflow: stage-based production reports, real-time tracking, design orders, ticketing and chat.",
    problem:
      "Industrial construction projects bring together structure geometry, material and weight choices, construction methods, pricing and production status. The platform was built from scratch to bring those steps into one product shared by customers and manufacturers, from 3D configuration through ordering, production reports and real-time tracking.",
    role: "Front-End Developer at Fabrinow — sole developer",
    responsibilities: [
      "Built the industrial construction platform from scratch as the sole developer.",
      "Developed the customer and manufacturer panels with Next.js and Tailwind CSS.",
      "Designed the Fabrinow panel at app.fabrinow.com; the public website is fabrinow.com.",
      "Implemented real-time interaction with 3D models.",
      "Built material and weight selection, intelligent construction-method recommendations and parametric pricing.",
      "Designed the complete order workflow with stage-based production reports and real-time tracking.",
      "Implemented design orders, ticketing and chat.",
    ],
    technologies: ["Next.js", "Tailwind CSS"],
    features: [
      "Customer and manufacturer panels.",
      "Real-time 3D model interaction.",
      "Material and weight selection.",
      "Intelligent construction-method recommendations.",
      "Parametric pricing.",
      "Complete order workflow with stage-based production reports and real-time tracking.",
      "Design orders, ticketing and chat.",
    ],
    challenges:
      "The product had to be built from scratch end to end by one front-end developer, covering both customer and manufacturer panels and connecting 3D model interaction, pricing, design orders, production stages, real-time tracking, ticketing and chat in one interface.",
    solutions:
      "Built the front end with Next.js and Tailwind CSS, created the customer and manufacturer panels, implemented real-time 3D model interaction with material and weight selection, intelligent construction-method recommendations and parametric pricing, and designed the complete order workflow with stage-based production reports, real-time tracking, design orders, ticketing and chat.",
    screenshots: [],
    screenshotsNote: "No screenshots have been added for this project yet.",
    links: [
      { label: "Fabrinow website", href: "https://fabrinow.com/" },
      { label: "Fabrinow panel I designed", href: "https://app.fabrinow.com/" },
    ],
    linksNote: null,
  },
];

export function getProjectBySlug(slug: string): Project | undefined {
  return projects.find((project) => project.slug === slug);
}
