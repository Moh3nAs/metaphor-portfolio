import type { Metadata } from "next";
import Link from "next/link";
import { SeoPage } from "@/components/seo/SeoPage";
import { profile } from "@/content/profile";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "About Me",
  description:
    "About Mohsen Aslani — Front-End Developer building large-scale, bilingual interfaces with Next.js, React and TypeScript, with a Civil Engineering background.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <SeoPage>
      <h1>About {profile.name}</h1>
      <p className="text-sm font-bold">
        {profile.role} ·{" "}
        <span lang="fa" dir="rtl" className="font-persian">
          {profile.persianName}
        </span>
      </p>
      <p className="mt-3 max-w-[72ch] text-base">{profile.tagline}</p>
      {profile.longBio.map((paragraph) => (
        <p key={paragraph} className="mt-3 max-w-[72ch]">
          {paragraph}
        </p>
      ))}

      <div className="seo-card">
        <h2>Details</h2>
        <p>
          <strong>Location:</strong>{" "}
          {profile.location ?? "Not provided yet — add it in src/content/profile.ts."}
        </p>
        <p>
          <strong>Personal interests:</strong>{" "}
          {profile.personalInterests && profile.personalInterests.length > 0
            ? profile.personalInterests.join(", ")
            : "Not provided yet — add them in src/content/profile.ts."}
        </p>
      </div>

      <div className="seo-card">
        <h2>Professional interests</h2>
        <ul>
          {profile.professionalInterests.map((interest) => (
            <li key={interest}>{interest}</li>
          ))}
        </ul>
      </div>

      <div className="seo-card">
        <h2>Working philosophy</h2>
        <ul>
          {profile.workingPhilosophy.map((principle) => (
            <li key={principle}>{principle}</li>
          ))}
        </ul>
      </div>

      <p className="mt-4">
        Continue to <Link href="/experience">Experience</Link>,{" "}
        <Link href="/projects">Projects</Link> or <Link href="/skills">Skills</Link>.
      </p>
    </SeoPage>
  );
}
