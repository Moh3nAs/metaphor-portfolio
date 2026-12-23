import Link from "next/link";
import { SeoNav } from "@/components/seo/SeoPage";

export default function NotFound() {
  return (
    <main id="portfolio-content" className="seo-page">
      <SeoNav />
      <h1>404 — Page not found</h1>
      <p className="max-w-[72ch]">
        This address does not match any page in Mohsen Aslani&apos;s portfolio. The page may have
        moved, or the link may be mistyped.
      </p>
      <div className="seo-card">
        <p>
          Return to the <Link href="/">desktop home</Link>, or jump straight to{" "}
          <Link href="/about">About</Link>, <Link href="/experience">Experience</Link>,{" "}
          <Link href="/projects">Projects</Link>, <Link href="/skills">Skills</Link>,{" "}
          <Link href="/resume">Resume</Link> or <Link href="/contact">Contact</Link>.
        </p>
      </div>
    </main>
  );
}
