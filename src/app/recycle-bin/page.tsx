import type { Metadata } from "next";
import Link from "next/link";
import { SeoPage } from "@/components/seo/SeoPage";
import { relics } from "@/features/recycle-bin/relics";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Recycle Bin",
  description:
    "The playful Recycle Bin of Mohsen OS 98: discarded web-development relics such as layout tables and div soup, with the lesson each one teaches.",
  path: "/recycle-bin",
});

export default function RecycleBinPage() {
  return (
    <SeoPage>
      <h1>Recycle Bin</h1>
      <p className="max-w-[72ch]">
        A playful corner of the portfolio: {relics.length} discarded web-development habits, kept
        as a reminder of what good front-end engineering leaves behind.
      </p>
      <div className="seo-card">
        <ul>
          {relics.map((relic) => (
            <li key={relic.id}>
              <strong>{relic.name}</strong> ({relic.kind}) — {relic.epitaph} <em>Lesson:</em>{" "}
              {relic.lesson}
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-4">
        Open the Recycle Bin app from the desktop to restore relics to the nostalgia shelf. Back to{" "}
        <Link href="/projects">serious work</Link> or <Link href="/about">About Mohsen</Link>.
      </p>
    </SeoPage>
  );
}
