/**
 * Global site configuration. Update NEXT_PUBLIC_SITE_URL in production so
 * canonical URLs, Open Graph URLs, sitemap and JSON-LD all use the real domain.
 */
const rawUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://mohsen-aslani.example";

function normalizeUrl(value: string): string {
  try {
    const url = new URL(value);
    return url.origin;
  } catch {
    console.warn(
      `[site] NEXT_PUBLIC_SITE_URL is not a valid URL ("${value}"). Falling back to the placeholder domain.`,
    );
    return "https://mohsen-aslani.example";
  }
}

export const siteConfig = {
  name: "Mohsen Aslani",
  persianName: "محسن اصلانی",
  shortName: "Mohsen OS 98",
  role: "Front-End Developer",
  url: normalizeUrl(rawUrl),
  locale: "en_US",
  language: "en",
  title: "Mohsen Aslani — Front-End Developer | Mohsen OS 98",
  description:
    "The portfolio of Mohsen Aslani, Front-End Developer (Next.js, React, TypeScript), presented as a Windows 98-inspired personal operating system. Explore experience, projects, skills, resume, Paint, Minesweeper and more.",
  ogImage: "/images/og-cover.png",
  ogImageWidth: 1200,
  ogImageHeight: 630,
  themeColor: "#008080",
  twitterHandle: null as string | null,
} as const;

export function absoluteUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${siteConfig.url}${normalizedPath === "/" ? "/" : normalizedPath}`;
}
