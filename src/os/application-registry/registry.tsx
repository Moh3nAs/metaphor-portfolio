"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { AppLoading } from "@/components/errors/AppLoading";
import type { AppId } from "@/types/app";

/**
 * UI entry points for every registered application. Metadata stays in
 * `metadata.ts`; this module is the only place that binds an app id to its
 * lazily loaded React component. Adding an app means adding metadata plus one
 * entry here — the window manager never changes.
 */
export const appComponents: Readonly<Record<AppId, ComponentType>> = {
  "my-computer": dynamic(() => import("@/apps/my-computer/MyComputerApp"), {
    loading: () => <AppLoading />,
  }),
  about: dynamic(() => import("@/apps/about/AboutApp"), { loading: () => <AppLoading /> }),
  experience: dynamic(() => import("@/apps/experience/ExperienceApp"), {
    loading: () => <AppLoading />,
  }),
  projects: dynamic(() => import("@/apps/projects/ProjectsApp"), { loading: () => <AppLoading /> }),
  skills: dynamic(() => import("@/apps/skills/SkillsApp"), { loading: () => <AppLoading /> }),
  resume: dynamic(() => import("@/apps/resume/ResumeApp"), { loading: () => <AppLoading /> }),
  contact: dynamic(() => import("@/apps/contact/ContactApp"), { loading: () => <AppLoading /> }),
  "control-panel": dynamic(() => import("@/apps/control-panel/ControlPanelApp"), {
    loading: () => <AppLoading />,
  }),
  notepad: dynamic(() => import("@/apps/notepad/NotepadApp"), { loading: () => <AppLoading /> }),
  terminal: dynamic(() => import("@/apps/terminal/TerminalApp"), { loading: () => <AppLoading /> }),
  paint: dynamic(() => import("@/apps/paint/PaintApp"), { loading: () => <AppLoading /> }),
  help: dynamic(() => import("@/apps/help/HelpApp"), { loading: () => <AppLoading /> }),
  "recycle-bin": dynamic(() => import("@/apps/recycle-bin/RecycleBinApp"), {
    loading: () => <AppLoading />,
  }),
  secret: dynamic(() => import("@/apps/secret/SecretApp"), { loading: () => <AppLoading /> }),
  minesweeper: dynamic(() => import("@/apps/minesweeper/MinesweeperApp"), {
    loading: () => <AppLoading />,
  }),
  snake: dynamic(() => import("@/apps/snake/SnakeApp"), { loading: () => <AppLoading /> }),
};
