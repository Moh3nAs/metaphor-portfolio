import type { Metadata } from "next";
import Link from "next/link";
import { SeoPage } from "@/components/seo/SeoPage";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Minesweeper",
  description:
    "Play classic Minesweeper inside Mohsen OS 98: Beginner, Intermediate and Expert boards, first-click safety, chording, keyboard play, Flag mode for touch and persistent best times.",
  path: "/games/minesweeper",
});

export default function MinesweeperPage() {
  return (
    <SeoPage>
      <h1>Minesweeper</h1>
      <p className="max-w-[72ch]">
        The classic puzzle, built into Mohsen OS 98. Open the Minesweeper icon on the desktop or
        from Start → Games. The game logic is powered by a pure, tested engine.
      </p>
      <div className="seo-card">
        <h2>How to play</h2>
        <ul>
          <li>Your first click is always safe: mines are placed only after you open a cell, away from it and its neighbours.</li>
          <li>Numbers count the mines in the eight neighbouring cells; empty cells flood-fill automatically.</li>
          <li>Right-click to flag a suspected mine, or turn on Flag mode for touch screens.</li>
          <li>Click a revealed number with all its flags placed to chord and open the remaining neighbours.</li>
          <li>Keyboard: arrows move, Enter or Space opens/chords, F flags, Home/End jump to row edges.</li>
          <li>Three difficulties: Beginner (9 × 9, 10 mines), Intermediate (16 × 16, 40 mines), Expert (16 × 30, 99 mines).</li>
          <li>Best times are saved in your browser.</li>
        </ul>
      </div>
      <p className="mt-4">
        Try <Link href="/games/snake">Snake</Link> or <Link href="/paint">Paint</Link>, or read{" "}
        <Link href="/help">Help</Link>.
      </p>
    </SeoPage>
  );
}
