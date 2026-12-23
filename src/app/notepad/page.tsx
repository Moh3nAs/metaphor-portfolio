import type { Metadata } from "next";
import Link from "next/link";
import { SeoPage } from "@/components/seo/SeoPage";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Notepad",
  description:
    "A simple retro Notepad built into Mohsen OS 98. Notes auto-save locally in your browser and can be downloaded as plain text.",
  path: "/notepad",
});

export default function NotepadPage() {
  return (
    <SeoPage>
      <h1>Notepad</h1>
      <p className="max-w-[72ch]">
        Notepad is an interactive note editor included with Mohsen OS 98. Open it from the desktop
        or Start → Accessories to write notes; your text is validated and auto-saved to this
        browser&apos;s local storage, never sent to a server.
      </p>
      <div className="seo-card">
        <h2>Features</h2>
        <ul>
          <li>Auto-save while typing plus Ctrl+S for an immediate save.</li>
          <li>Line, word and character counts.</li>
          <li>Tab inserts indentation.</li>
          <li>Download the note as a dated .txt file.</li>
          <li>New note clears the saved text after a confirmation dialog.</li>
        </ul>
      </div>
      <p className="mt-4">
        Looking for something else? Try <Link href="/terminal">Terminal</Link>,{" "}
        <Link href="/paint">Paint</Link> or <Link href="/help">Help</Link>.
      </p>
    </SeoPage>
  );
}
