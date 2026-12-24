export interface Profile {
  name: string;
  persianName: string;
  role: string;
  tagline: string;
  shortBio: string;
  longBio: string[];
  /** `null` means the supplied brief did not include a location. */
  location: string | null;
  professionalInterests: string[];
  workingPhilosophy: string[];
  /** `null` until Mohsen supplies personal interests. */
  personalInterests: string[] | null;
  avatarAlt: string;
}

/**
 * Source of truth for professional facts.
 * Every claim below comes from the project brief. Fields that were not
 * supplied are explicitly `null` and rendered as editable placeholders.
 */
export const profile: Profile = {
  name: "Mohsen Aslani",
  persianName: "محسن اصلانی",
  role: "Front-End Developer",
  tagline: "I build large-scale, bilingual interfaces with Next.js, React, and TypeScript.",
  shortBio:
    "Front-End Developer with experience rebuilding a large organizational automation platform and independently developing an industrial construction platform. Master's degree in Civil Engineering with a consulting engineering background.",
  longBio: [
    "I work at the intersection of complex business requirements and interfaces people use every day. At Bahman Gostar I contributed to rebuilding a large organizational automation platform, including more than 100 reusable components or modules and more than 100 complex forms.",
    "I also independently developed an industrial construction platform covering 3D model interaction, material and weight selection, intelligent construction recommendations, parametric pricing, order tracking, and production reports.",
    "My Civil Engineering background and consulting experience in large-scale infrastructure and construction projects help me understand technical domains before turning them into clear, dependable software.",
  ],
  location: null,
  professionalInterests: [
    "Large-scale front-end architecture",
    "Accessible, reusable component systems",
    "Bilingual (Persian/English) interfaces",
    "Complex forms and workflow-heavy applications",
    "Domain-driven tools for engineering and construction",
  ],
  workingPhilosophy: [
    "Clarity comes before cleverness: code should be understandable by the next engineer.",
    "Accessibility is part of the definition of done, not a final polish step.",
    "Reusable components are valuable when they remove repetition without hiding intent.",
    "Professional content should stay easy to find, even inside a playful experience.",
    "Validate what you persist, handle what can fail, and never fake a success state.",
  ],
  personalInterests: null,
  avatarAlt: "Pixel-art portrait of Mohsen Aslani wearing glasses and a grey hoodie",
};

export const avatarPath = "/images/about-portrait.webp";
