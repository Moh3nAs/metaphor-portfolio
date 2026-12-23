import type { Metadata } from "next";
import Link from "next/link";
import { SeoPage } from "@/components/seo/SeoPage";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Paint",
  description:
    "Pixel-art Paint built into Mohsen OS 98: pencil, eraser, flood fill, line and rectangle tools, a 16-colour palette, undo/redo and crisp PNG export.",
  path: "/paint",
});

export default function PaintPage() {
  return (
    <SeoPage>
      <h1>Paint</h1>
      <p className="max-w-[72ch]">
        Paint is a real pixel-art editor included with Mohsen OS 98. It works with the mouse, touch
        and a keyboard pixel cursor, and exports crisp PNG files scaled 10× from the 64 × 48 canvas.
      </p>
      <div className="seo-card">
        <h2>Features</h2>
        <ul>
          <li>Pencil, eraser, flood fill, line and rectangle tools.</li>
          <li>16-colour palette with a live colour preview.</li>
          <li>40-step undo and redo (Ctrl+Z / Ctrl+Y).</li>
          <li>Keyboard pixel cursor: arrow keys move, Shift+arrows jump 4 px, Enter or Space applies the tool.</li>
          <li>Ctrl+S or Export PNG downloads a 640 × 480 PNG of your drawing.</li>
        </ul>
      </div>
      <p className="mt-4">
        Play <Link href="/games/minesweeper">Minesweeper</Link> or{" "}
        <Link href="/games/snake">Snake</Link> next, or read the <Link href="/help">Help manual</Link>.
      </p>
    </SeoPage>
  );
}
