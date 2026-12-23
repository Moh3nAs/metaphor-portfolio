import type { Metadata } from "next";
import Link from "next/link";
import { SeoPage } from "@/components/seo/SeoPage";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Snake",
  description:
    "Play a pixel-art Snake game inside Mohsen OS 98: arrow keys or WASD, swipe gestures on touch screens, an on-screen pad, pause and a saved high score.",
  path: "/games/snake",
});

export default function SnakePage() {
  return (
    <SeoPage>
      <h1>Snake</h1>
      <p className="max-w-[72ch]">
        A pixel-art Snake game rendered on a crisp canvas, included with Mohsen OS 98. Open it from
        the desktop or Start → Games.
      </p>
      <div className="seo-card">
        <h2>How to play</h2>
        <ul>
          <li>Steer with the arrow keys or W A S D; quick turns are buffered so nothing is lost.</li>
          <li>Eat apples to grow by one segment and score 10 points. Each apple speeds the snake up slightly.</li>
          <li>Hitting a wall or your own body ends the game; the game pauses automatically if the browser loses focus.</li>
          <li>Press Space or use the Pause button to pause and resume; Enter starts a new game.</li>
          <li>On touch screens, swipe on the board or use the on-screen direction pad.</li>
          <li>Fill the entire board to win, and your high score is saved in your browser.</li>
        </ul>
      </div>
      <p className="mt-4">
        Try <Link href="/games/minesweeper">Minesweeper</Link> or <Link href="/paint">Paint</Link>, or
        read <Link href="/help">Help</Link>.
      </p>
    </SeoPage>
  );
}
