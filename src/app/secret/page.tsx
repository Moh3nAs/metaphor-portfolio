import type { Metadata } from "next";
import Link from "next/link";
import { SeoPage } from "@/components/seo/SeoPage";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Secret Room",
  description: "A hidden room in Mohsen OS 98 for curious visitors.",
  path: "/secret",
  index: false,
});

export default function SecretPage() {
  return (
    <SeoPage>
      <h1>Secret Room</h1>
      <p className="max-w-[72ch]">
        This room is hidden in Mohsen OS 98. It unlocks once a certain classic cheat code is
        entered on the desktop, and it is never required for any professional information.
      </p>
      <p className="mt-3">
        Everything about Mohsen&apos;s work stays open: <Link href="/projects">Projects</Link>,{" "}
        <Link href="/experience">Experience</Link>, <Link href="/skills">Skills</Link> and the{" "}
        <Link href="/resume">Resume</Link>.
      </p>
    </SeoPage>
  );
}
