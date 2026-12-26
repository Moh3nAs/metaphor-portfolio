import type { Metadata } from "next";
import Link from "next/link";
import { SeoPage } from "@/components/seo/SeoPage";
import { buildPageMetadata } from "@/lib/seo";
import { shortcutGroups } from "@/os/shortcuts/registry";

export const metadata: Metadata = buildPageMetadata({
  title: "Help",
  description:
    "Help manual for Mohsen OS 98: getting started, every keyboard shortcut, accessibility features and how to navigate the portfolio desktop.",
  path: "/help",
});

export default function HelpPage() {
  return (
    <SeoPage>
      <h1>Mohsen OS 98 Help</h1>
      <p className="max-w-[72ch]">
        Mohsen OS 98 is a Windows 98-inspired portfolio desktop. Every professional section opens
        as an application window with a real URL, and every page here is also available as plain
        server-rendered HTML. Start at the desktop (<Link href="/">home</Link>) and double-click an
        icon, or use the Start menu.
      </p>

      <div className="seo-card">
        <h2>Getting started</h2>
        <ul>
          <li>The desktop is the home screen. Open icons with a double-click, or a single tap on touch screens.</li>
          <li>Desktop icons snap to a grid when dragged. Dropping onto an occupied cell is rejected and the icon returns to its previous cell. Saved Notepad notes can be dragged onto the Recycle Bin to delete them after confirmation; main icons cannot be deleted.</li>
          <li>Drag title bars to move windows; drag edges or corners to resize; double-click a title bar to maximize.</li>
          <li>Use the taskbar to switch, minimize and restore windows, and the system tray to toggle Clippy and sounds.</li>
          <li>The address bar shows each window&apos;s real URL. Refresh or share a link to reopen the same application page.</li>
          <li>On phones and narrow tablets the site switches to a full-screen mobile OS with a launcher and dock.</li>
        </ul>
      </div>

      <div className="seo-card">
        <h2>Keyboard shortcuts</h2>
        {shortcutGroups.map((group) => (
          <section key={group.title} className="mt-3">
            <h3>{group.title}</h3>
            <p className="text-xs">{group.description}</p>
            <ul>
              {group.items.map((item) => (
                <li key={item.id}>
                  {item.keys.map((combo) => combo.join(" + ")).join(" or ")} — {item.description}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div className="seo-card">
        <h2>Accessibility</h2>
        <ul>
          <li>Windows, menus, dialogs and games are fully keyboard operable with visible focus indicators.</li>
          <li>With a desktop icon focused, Ctrl+arrow keys move it one grid cell; Enter opens it and F2 renames renamable icons.</li>
          <li>A focused window title bar can move (arrow keys), resize (Shift+arrows) and maximize (Enter) the window.</li>
          <li>Dialogs trap focus and restore it to the control that opened them; Escape closes menus and dialogs.</li>
          <li>Screen readers receive polite announcements for window changes, game results, save states and form errors.</li>
          <li>Control Panel → Accessibility offers high contrast, larger text and reduced motion, and the OS respects your device&apos;s reduced-motion setting.</li>
          <li>Printing the Resume hides the desktop and prints a clean copy of the server-rendered resume.</li>
        </ul>
      </div>

      <div className="seo-card">
        <h2>Content status</h2>
        <p>
          Professional details come from my resume. The downloadable PDF and the print view are
          generated from the same content as the Resume app. Fabrinow&apos;s public website and the
          panel I designed are linked from the Projects app; the organizational automation platform
          has not been publicly released, so it has no public demo or source links. Persian/RTL
          translation is planned but not implemented yet; the interface is English-only. See the{" "}
          <Link href="/resume">resume</Link> and <Link href="/contact">contact page</Link>.
        </p>
      </div>

      <p className="mt-4">
        Explore the <Link href="/projects">projects</Link>, read <Link href="/about">about me</Link>{" "}
        or get in touch via <Link href="/contact">contact</Link>.
      </p>
    </SeoPage>
  );
}
