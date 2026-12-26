export interface Profile {
  name: string;
  persianName: string;
  role: string;
  tagline: string;
  shortBio: string;
  longBio: string[];
  location: string;
  professionalInterests: string[];
  workingPhilosophy: string[];
  personalInterests: string[];
  avatarAlt: string;
}

/**
 * Source of truth for professional facts, taken from Mohsen's resume and
 * details he supplied for the portfolio.
 */
export const profile: Profile = {
  name: "Mohsen Aslani",
  persianName: "محسن اصلانی",
  role: "Front-End Developer",
  tagline: "I build large-scale, bilingual interfaces with Next.js, React, and TypeScript.",
  shortBio:
    "Front-End Developer with more than 4 years of experience in Next.js and TypeScript. I rebuilt an organizational automation platform for a client at Bank Melli scale with tens of thousands of users, and built an industrial construction platform from scratch as the sole developer.",
  longBio: [
    "I'm a Front-End Developer with more than four years of experience in Next.js and TypeScript. At Faragostar, I rebuilt version 8 of an organizational automation platform from scratch for a client at Bank Melli scale with tens of thousands of users, including more than 100 reusable components and nearly 100 complex forms.",
    "Before that, at Fabrinow, I independently built an industrial construction platform from scratch with Next.js and Tailwind CSS. It covers 3D model interaction, material and weight selection, intelligent construction-method recommendations, parametric pricing, and a complete order workflow with production reports, real-time tracking, design orders, ticketing, and chat. The public website is fabrinow.com, and I designed the panel at app.fabrinow.com.",
    "My Civil Engineering background includes consulting work on large-scale projects such as courthouses in Shahr-e Kord and Isfahan, underground water structures, Bustan roads in Qom, and the Andisheh Cultural Center. That experience helps me understand technical domains before turning them into clear, dependable software.",
  ],
  location: "Tehran, Iran",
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
  personalInterests: [
    "Gaming",
    "Watching movies",
    "Listening to post-rock music",
    "FC Barcelona",
  ],
  avatarAlt: "Pixel-art portrait of me wearing glasses and a grey hoodie",
};

export const avatarPath = "/images/about-portrait.webp";
