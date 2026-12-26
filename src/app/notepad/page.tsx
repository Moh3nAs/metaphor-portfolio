import type { Metadata } from "next";
import Link from "next/link";
import { SeoPage } from "@/components/seo/SeoPage";
import { NOTEPAD_MAX_NOTES } from "@/features/notepad/storage";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Notepad",
  description:
    "A plain text Notepad built into Mohsen OS 98. Write notes, name them, save up to three on the desktop, reopen them later and download them as plain text.",
  path: "/notepad",
});

export default function NotepadPage() {
  return (
    <SeoPage>
      <h1>Notepad</h1>
      <p className="max-w-[72ch]">
        Notepad is the plain text editor included with Mohsen OS 98. Open it from the desktop or
        Start → Accessories and start typing. Saving asks for a name and places the note on the
        desktop as an icon, up to {NOTEPAD_MAX_NOTES} saved notes. Saved notes can be reopened from
        their desktop icon or from the saved-notes strip inside Notepad. Nothing is sent to a
        server: notes are validated and stored in this browser&apos;s local storage.
      </p>
      <div className="seo-card">
        <h2>Features</h2>
        <ul>
          <li>Write freely in a plain text editor that starts blank each time.</li>
          <li>Save (or press Ctrl+S) to name a note and keep it on the desktop.</li>
          <li>Reopen, edit, update or delete saved notes; deleting frees a slot.</li>
          <li>When {NOTEPAD_MAX_NOTES} notes already exist, Clippy warns that storage is full and a new note cannot be saved until one is deleted.</li>
          <li>Line, word and character counts, plus Tab for indentation.</li>
          <li>Download the current note as a .txt file.</li>
          <li>New note clears the editor after a confirmation if there are unsaved changes.</li>
        </ul>
      </div>
      <p className="mt-4">
        Looking for something else? Try <Link href="/terminal">Terminal</Link>,{" "}
        <Link href="/paint">Paint</Link> or <Link href="/help">Help</Link>.
      </p>
    </SeoPage>
  );
}
