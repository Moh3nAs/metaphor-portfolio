import type { Metadata } from "next";
import Link from "next/link";
import { SeoPage } from "@/components/seo/SeoPage";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Control Panel",
  description:
    "Customise Mohsen OS 98: wallpaper, theme, sounds, Clippy assistant, maximum open windows, high contrast, larger text and reduced motion.",
  path: "/control-panel",
});

export default function ControlPanelPage() {
  return (
    <SeoPage>
      <h1>Control Panel</h1>
      <p className="max-w-[72ch]">
        The Control Panel is an interactive settings application. Every option updates real,
        validated state saved in your browser. Open it from the desktop or the Start menu, or deep
        link directly to a category:
      </p>
      <div className="seo-card">
        <h2>Settings categories</h2>
        <ul>
          <li>
            <Link href="/control-panel#display">Display</Link> — four original pixel-art wallpapers
            and the Classic 98 / Midnight theme.
          </li>
          <li>
            <Link href="/control-panel#sound">Sound</Link> — synthesized system sounds with a test
            button.
          </li>
          <li>
            <Link href="/control-panel#clippy">Clippy</Link> — turn the assistant on or off and
            choose how often it speaks.
          </li>
          <li>
            <Link href="/control-panel#windows">Windows</Link> — set the maximum number of open
            windows between 3 and 12 (default 8).
          </li>
          <li>
            <Link href="/control-panel#accessibility">Accessibility</Link> — high contrast, larger
            text and reduced motion.
          </li>
          <li>
            <Link href="/control-panel#language">Language</Link> — English is active; Persian/RTL
            is planned but not implemented yet.
          </li>
          <li>
            <Link href="/control-panel#system">System</Link> — easter egg progress and a reset to
            default preferences.
          </li>
        </ul>
      </div>
      <p className="mt-4">
        Preferences are stored only in this browser. No account, analytics or personal data is
        collected. See <Link href="/help">Help</Link> for everything else the OS can do.
      </p>
    </SeoPage>
  );
}
