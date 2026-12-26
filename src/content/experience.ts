export interface ExperienceEntry {
  id: string;
  organization: string;
  role: string;
  period: string;
  summary: string;
  highlights: string[];
  technologies: string[];
}

/** Professional experience transcribed from Mohsen's resume. */
export const experience: ExperienceEntry[] = [
  {
    id: "faragostar",
    organization: "Faragostar",
    role: "Front-End Developer",
    period: "Jan 2024 – Present",
    summary:
      "Rebuilt version 8 of a large organizational automation platform from scratch for a client at Bank Melli scale with tens of thousands of users.",
    highlights: [
      "Rebuilt version 8 of the organizational automation platform from scratch with Next.js, TypeScript and MUI for a client at Bank Melli scale, serving tens of thousands of users.",
      "Improved the user experience over version 7 by eliminating full-page reloads and enabling seamless navigation.",
      "Designed modular, reusable base components used across more than 100 components.",
      "Implemented nearly 100 complex forms with React Hook Form and migrated validation from Yup to Zod.",
      "Implemented the core system modules, including correspondence, calendar and announcements.",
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
  },
  {
    id: "fabrinow",
    organization: "Fabrinow",
    role: "Front-End Developer",
    period: "Oct 2022 – Jan 2024",
    summary:
      "Independently built an industrial construction platform from scratch with Next.js and Tailwind CSS, covering 3D model interaction, material selection, pricing and a complete order workflow.",
    highlights: [
      "Built the industrial construction platform from scratch with Next.js and Tailwind CSS as the sole developer, including the customer and manufacturer panels.",
      "Designed the Fabrinow panel at app.fabrinow.com; the public website is fabrinow.com.",
      "Implemented real-time interaction with 3D models, material and weight selection, intelligent construction-method recommendations, and parametric pricing.",
      "Designed the complete order workflow with stage-based production reports and real-time tracking, design orders, ticketing and chat.",
    ],
    technologies: ["Next.js", "Tailwind CSS"],
  },
  {
    id: "tarh-va-taavon",
    organization: "Tarh va Taavon Consulting Engineers",
    role: "Civil Engineer",
    period: "2018 – 2021",
    summary:
      "Worked in civil engineering consulting on the design of large-scale infrastructure, water, road and building projects.",
    highlights: [
      "Designed large-scale projects including the courthouses of Shahr-e Kord and Isfahan, underground water structures, Bustan roads in Qom, and the Andisheh Cultural Center.",
      "Worked with AutoCAD, ETABS, SAFE and Civil 3D.",
    ],
    technologies: ["AutoCAD", "ETABS", "SAFE", "Civil 3D"],
  },
];
