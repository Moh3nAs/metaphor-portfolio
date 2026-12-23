import type { Metadata } from "next";
import Link from "next/link";
import { SeoPage } from "@/components/seo/SeoPage";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "My Computer",
  description:
    "Browse the Mohsen OS 98 filesystem: professional folders for About, Experience, Projects, Skills, Resume and Contact, plus accessories and games.",
  path: "/my-computer",
});

const FOLDERS: ReadonlyArray<{ href: string; name: string; description: string }> = [
  { href: "/about", name: "About Me", description: "Profile, approach to work and background." },
  { href: "/experience", name: "Experience", description: "Professional experience records." },
  { href: "/projects", name: "Projects", description: "Case study folders and a detail viewer." },
  { href: "/skills", name: "Skills", description: "Technologies grouped by category." },
  { href: "/resume", name: "Resume", description: "Resume with PDF download and printing." },
  { href: "/contact", name: "Contact", description: "Channels and validated message form." },
];

export default function MyComputerPage() {
  return (
    <SeoPage>
      <h1>My Computer</h1>
      <p className="max-w-[72ch]">
        In Mohsen OS 98, My Computer browses Mohsen&apos;s professional world as a filesystem. The
        folders inside it open the same portfolio applications as the desktop:
      </p>
      <div className="seo-card">
        <ul>
          {FOLDERS.map((folder) => (
            <li key={folder.href}>
              <Link href={folder.href}>{folder.name}</Link> — {folder.description}
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-4">
        Utilities such as <Link href="/control-panel">Control Panel</Link>,{" "}
        <Link href="/notepad">Notepad</Link>, <Link href="/terminal">Terminal</Link> and{" "}
        <Link href="/paint">Paint</Link> live in Start → Accessories. Games are in{" "}
        <Link href="/games/minesweeper">Minesweeper</Link> and <Link href="/games/snake">Snake</Link>.
      </p>
    </SeoPage>
  );
}
