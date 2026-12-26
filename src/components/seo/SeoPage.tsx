import Link from "next/link";
import type { ReactNode } from "react";

const NAV_LINKS: ReadonlyArray<{ href: string; label: string }> = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/experience", label: "Experience" },
  { href: "/projects", label: "Projects" },
  { href: "/skills", label: "Skills" },
  { href: "/resume", label: "Resume" },
  { href: "/contact", label: "Contact" },
  { href: "/help", label: "Help" },
];

/**
 * Server-rendered navigation. It gives search engines real crawlable links to
 * every portfolio page and gives visitors without JavaScript a way to browse.
 */
export function SeoNav() {
  return (
    <nav className="seo-nav" aria-label="Portfolio pages">
      {NAV_LINKS.map((link) => (
        <Link key={link.href} href={link.href}>
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

/**
 * Shared shell for the server-rendered fallback of every route. The OS shell
 * covers it visually once JavaScript loads; it stays in the DOM for search
 * engines, no-JavaScript visitors and printing (see `.seo-page` in globals.css).
 */
export function SeoPage({ children }: { children: ReactNode }) {
  return (
    <main id="portfolio-content" className="seo-page">
      <SeoNav />
      {children}
      <footer className="mt-10 border-t-2 border-win-shadow pt-3 text-xs">
        <p>
          I&apos;m Mohsen Aslani, Front-End Developer. Mohsen OS 98 is my Windows 98-inspired
          portfolio desktop. <Link href="/resume">Resume</Link> ·{" "}
          <Link href="/contact">Contact</Link> · <Link href="/help">Help</Link>
        </p>
      </footer>
    </main>
  );
}
