"use client";

import { LayoutGrid, List } from "lucide-react";
import { useState } from "react";
import { FileExplorer, type ExplorerItem } from "@/components/file-explorer/FileExplorer";
import { RetroButton } from "@/components/ui/RetroControls";
import { profile } from "@/content/profile";
import { useAppRuntime } from "@/os/runtime/AppRuntimeContext";
import type { AppId } from "@/types/app";

interface ComputerItem {
  appId: AppId;
  route: string;
  item: ExplorerItem;
}

const COMPUTER_ITEMS: ComputerItem[] = [
  {
    appId: "about",
    route: "/about",
    item: {
      id: "about",
      name: "About Me",
      description: "Profile, approach to work and background.",
      icon: "about",
      kind: "folder",
      meta: "Profile",
    },
  },
  {
    appId: "experience",
    route: "/experience",
    item: {
      id: "experience",
      name: "Experience",
      description: "Bahman Gostar, the industrial construction platform and engineering background.",
      icon: "experience",
      kind: "folder",
      meta: "Career records",
    },
  },
  {
    appId: "projects",
    route: "/projects",
    item: {
      id: "projects",
      name: "Projects",
      description: "Draft case studies for the two featured projects.",
      icon: "projects",
      kind: "folder",
      meta: "Case studies",
    },
  },
  {
    appId: "skills",
    route: "/skills",
    item: {
      id: "skills",
      name: "Skills",
      description: "Technologies and capabilities grouped as installed components.",
      icon: "skills",
      kind: "folder",
      meta: "Components",
    },
  },
  {
    appId: "resume",
    route: "/resume",
    item: {
      id: "resume",
      name: "Resume",
      description: "Structured resume with PDF download and print.",
      icon: "resume",
      kind: "file",
      meta: "PDF + print",
    },
  },
  {
    appId: "contact",
    route: "/contact",
    item: {
      id: "contact",
      name: "Contact",
      description: "Contact channels and a validated message form.",
      icon: "contact",
      kind: "folder",
      meta: "Message form",
    },
  },
  {
    appId: "notepad",
    route: "/notepad",
    item: {
      id: "notepad",
      name: "Notepad",
      description: "A local notepad for your own notes.",
      icon: "notepad",
      kind: "app",
      meta: "Accessory",
    },
  },
  {
    appId: "control-panel",
    route: "/control-panel",
    item: {
      id: "control-panel",
      name: "Control Panel",
      description: "Wallpaper, theme, sound, Clippy, window limit and accessibility.",
      icon: "control-panel",
      kind: "app",
      meta: "Settings",
    },
  },
  {
    appId: "help",
    route: "/help",
    item: {
      id: "help",
      name: "Help",
      description: "Shortcuts, navigation help and tips.",
      icon: "help",
      kind: "file",
      meta: "Documentation",
    },
  },
];

/**
 * My Computer: the portfolio filesystem. Every object is a real shortcut into
 * a registered application; "Open" and double-click both launch it.
 */
export default function MyComputerApp() {
  const runtime = useAppRuntime();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [view, setView] = useState<"icons" | "details">("icons");

  const handleOpen = (item: ExplorerItem) => {
    const target = COMPUTER_ITEMS.find((entry) => entry.item.id === item.id);
    if (target) runtime.openApp(target.appId, target.route);
  };

  return (
    <div className="app-page h-full">
      <FileExplorer
        items={COMPUTER_ITEMS.map((entry) => entry.item)}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onOpen={handleOpen}
        address={["My Computer"]}
        ariaLabel="My Computer contents"
        view={view}
        statusHint={`${COMPUTER_ITEMS.length} objects — ${profile.name}'s portfolio drive`}
        emptyMessage="This drive is empty."
        headerActions={
          <>
            <button
              type="button"
              className="retro-icon-btn"
              aria-label="Icon view"
              title="Icon view"
              aria-pressed={view === "icons"}
              onClick={() => setView("icons")}
            >
              <LayoutGrid size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="retro-icon-btn"
              aria-label="Details view"
              title="Details view"
              aria-pressed={view === "details"}
              onClick={() => setView("details")}
            >
              <List size={14} aria-hidden="true" />
            </button>
          </>
        }
        sidebar={
          <div className="space-y-3">
            <div>
              <p className="font-pixel text-[10px]">LOCAL DISK (C:)</p>
              <p className="mt-1 text-win-muted">Portfolio drive</p>
            </div>
            <div className="bevel-thin-sunken p-2 text-[11px] leading-relaxed">
              <p>
                <strong>{profile.name}</strong>
                <br />
                {profile.role}
              </p>
            </div>
            <p className="text-[11px] leading-relaxed text-win-muted">
              Everything here is part of the portfolio. Pick an object and choose Open, or
              double-click it.
            </p>
            <RetroButton compact className="w-full" onClick={() => runtime.openApp("resume", "/resume")}>
              Open resume
            </RetroButton>
          </div>
        }
      />
    </div>
  );
}
