import type { Metadata } from "next";
import Link from "next/link";
import { SeoPage } from "@/components/seo/SeoPage";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Terminal",
  description:
    "A safe, simulated portfolio terminal: explore Mohsen Aslani's about, experience, projects, skills, resume and contact from the command line, or open apps by name.",
  path: "/terminal",
});

const COMMANDS: ReadonlyArray<[string, string]> = [
  ["help", "List every command"],
  ["about", "Who is Mohsen Aslani?"],
  ["experience", "Work history and engineering background"],
  ["projects", "Case study slugs and summaries"],
  ["skills", "Technologies grouped by category"],
  ["resume", "Resume summary and PDF location"],
  ["contact", "Contact channels and message form"],
  ["open <app> [path]", "Open an application, e.g. open projects industrial-construction-platform"],
  ["ls", "List every registered application and its route"],
  ["whoami / date / echo / pwd", "Small system commands"],
  ["neofetch", "System information with pixel art"],
  ["history / clear", "Command history and screen clearing"],
];

export default function TerminalPage() {
  return (
    <SeoPage>
      <h1>Terminal</h1>
      <p className="max-w-[72ch]">
        Mohsen Shell (mohsen-sh 1.0) is a simulated terminal included with Mohsen OS 98. It is a
        whitelist-based interpreter: commands only read portfolio content or open applications. It
        never executes real programs, evaluates JavaScript or touches the filesystem.
      </p>
      <div className="seo-card">
        <h2>Commands</h2>
        <ul>
          {COMMANDS.map(([command, description]) => (
            <li key={command}>
              <code>{command}</code> — {description}
            </li>
          ))}
        </ul>
        <p className="text-xs">A couple of undocumented commands are hidden for curious visitors.</p>
      </div>
      <p className="mt-4">
        Prefer clicking? Visit <Link href="/projects">Projects</Link>,{" "}
        <Link href="/skills">Skills</Link> or <Link href="/contact">Contact</Link>.
      </p>
    </SeoPage>
  );
}
