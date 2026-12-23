import { describe, expect, it, vi } from "vitest";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";
import { resumeAsset } from "@/content/resume";
import {
  TERMINAL_COMMAND_NAMES,
  executeTerminalCommand,
  type TerminalContext,
} from "@/features/terminal/engine";

function createContext(overrides: Partial<TerminalContext> = {}) {
  const openApp = vi.fn();
  const unlock = vi.fn(() => true);
  const context: TerminalContext = {
    openApp,
    history: [],
    unlock,
    now: new Date("2026-03-14T15:09:26"),
    ...overrides,
  };
  return { context, openApp, unlock };
}

function textOf(result: ReturnType<typeof executeTerminalCommand>): string {
  return result.lines.map((line) => line.text).join("\n");
}

describe("Terminal engine", () => {
  it("ignores blank input", () => {
    const { context } = createContext();
    expect(executeTerminalCommand("   ", context)).toEqual({ lines: [] });
  });

  it("shows help with documented commands", () => {
    const { context } = createContext();
    const result = executeTerminalCommand("help", context);
    const text = textOf(result);
    expect(text).toContain("mohsen-sh 1.0");
    expect(text).toContain("open <app> [path]");
    expect(text).toContain("neofetch");
    expect(textOf(executeTerminalCommand("?", context))).toBe(text);
  });

  it("reads portfolio content for profile commands", () => {
    const { context } = createContext();
    expect(textOf(executeTerminalCommand("about", context))).toContain(profile.name);
    expect(textOf(executeTerminalCommand("projects", context))).toContain(projects[0]?.slug);
    expect(textOf(executeTerminalCommand("resume", context))).toContain(resumeAsset.href);
    expect(textOf(executeTerminalCommand("ls", context))).toContain("/projects");
    expect(textOf(executeTerminalCommand("ls", context))).toContain("(hidden)");
  });

  it("is case-insensitive and supports aliases", () => {
    const { context } = createContext();
    expect(textOf(executeTerminalCommand("WHOAMI", context))).toContain("visitor");
    expect(textOf(executeTerminalCommand("dir", context))).toContain("Applications on this computer");
    expect(textOf(executeTerminalCommand("pwd", context))).toBe("/home/visitor/portfolio");
    const cleared = executeTerminalCommand("cls", context);
    expect(cleared.clear).toBe(true);
    expect(cleared.lines).toEqual([]);
  });

  it("formats echo, date, history and neofetch from context", () => {
    const { context } = createContext({ history: ["help", "ls"] });
    expect(textOf(executeTerminalCommand("echo hello   world", context))).toBe("hello world");
    expect(textOf(executeTerminalCommand("date", context))).toContain("2026");
    expect(textOf(executeTerminalCommand("history", context))).toContain("1  help");
    expect(textOf(executeTerminalCommand("history", { ...context, history: [] }))).toContain(
      "No commands",
    );
    expect(textOf(executeTerminalCommand("neofetch", context))).toContain(profile.role);
  });

  it("reports unknown commands without executing anything", () => {
    const { context, openApp, unlock } = createContext();
    const result = executeTerminalCommand("rm -rf /", context);
    expect(result.lines[0]?.text).toContain("command not found: rm");
    expect(result.lines[0]?.tone).toBe("error");
    expect(openApp).not.toHaveBeenCalled();
    expect(unlock).not.toHaveBeenCalled();
  });

  describe("open", () => {
    it("requires an application name", () => {
      const { context, openApp } = createContext();
      const result = executeTerminalCommand("open", context);
      expect(textOf(result)).toContain("Usage: open <app> [path]");
      expect(openApp).not.toHaveBeenCalled();
    });

    it("rejects unknown applications", () => {
      const { context, openApp } = createContext();
      expect(textOf(executeTerminalCommand("open calculator", context))).toContain(
        "unknown application 'calculator'",
      );
      expect(openApp).not.toHaveBeenCalled();
    });

    it("blocks hidden applications", () => {
      const { context, openApp } = createContext();
      const result = executeTerminalCommand("open secret", context);
      expect(textOf(result)).toContain("not listed on this computer");
      expect(openApp).not.toHaveBeenCalled();
      expect(textOf(executeTerminalCommand("open recycle-bin", context))).toContain("not listed");
      expect(openApp).not.toHaveBeenCalled();
    });

    it("opens applications at their default route", () => {
      const { context, openApp } = createContext();
      const result = executeTerminalCommand("open notepad", context);
      expect(openApp).toHaveBeenCalledWith("notepad", "/notepad");
      expect(textOf(result)).toContain("Opening Notepad");
    });

    it("opens project slugs and rejects unknown slugs", () => {
      const { context, openApp } = createContext();
      const slug = projects[0]?.slug ?? "";
      executeTerminalCommand(`open projects ${slug}`, context);
      expect(openApp).toHaveBeenCalledWith("projects", `/projects/${slug}`);

      openApp.mockClear();
      const invalid = executeTerminalCommand("open projects does-not-exist", context);
      expect(textOf(invalid)).toContain("no project with slug 'does-not-exist'");
      expect(openApp).not.toHaveBeenCalled();
    });

    it("rejects paths that do not belong to the application", () => {
      const { context, openApp } = createContext();
      const result = executeTerminalCommand("open notepad /secret", context);
      expect(textOf(result)).toContain("is not a valid path for Notepad");
      expect(openApp).not.toHaveBeenCalled();
    });

    it("passes anchors and route paths to other apps", () => {
      const { context, openApp } = createContext();
      executeTerminalCommand("open control-panel accessibility", context);
      expect(openApp).toHaveBeenCalledWith("control-panel", "/control-panel#accessibility");

      openApp.mockClear();
      executeTerminalCommand("open projects /projects", context);
      expect(openApp).toHaveBeenCalledWith("projects", "/projects");
    });
  });

  describe("easter eggs", () => {
    it("unlocks the coffee easter egg once and then reports repeats", () => {
      const { context, unlock } = createContext();
      unlock.mockReturnValueOnce(true).mockReturnValueOnce(false);
      const first = executeTerminalCommand("coffee", context);
      expect(unlock).toHaveBeenCalledWith("terminal-coffee");
      expect(textOf(first)).toContain("Coffee Break unlocked");
      expect(textOf(first)).toContain("~ virtual coffee ~");
      const second = executeTerminalCommand("coffee", context);
      expect(textOf(second)).toContain("Another virtual coffee?");
    });

    it("supports sudo hire-mohsen and sudo coffee", () => {
      const { context, unlock } = createContext();
      const hire = executeTerminalCommand("sudo hire-mohsen", context);
      expect(unlock).toHaveBeenCalledWith("terminal-sudo");
      expect(textOf(hire)).toContain("Hired on the Spot");

      const coffee = executeTerminalCommand("sudo make-me-coffee", context);
      expect(unlock).toHaveBeenCalledWith("terminal-coffee");
      expect(textOf(coffee)).toContain("Coffee Break unlocked");
    });

    it("does not execute arbitrary sudo commands", () => {
      const { context, unlock } = createContext();
      expect(textOf(executeTerminalCommand("sudo", context))).toContain("usage: sudo <command>");
      const denied = executeTerminalCommand("sudo rm -rf /", context);
      expect(textOf(denied)).toContain("not permitted in this simulated terminal");
      expect(textOf(denied)).toContain("Nothing was executed");
      expect(unlock).not.toHaveBeenCalled();
    });
  });

  it("documents every top-level command name", () => {
    expect(new Set(TERMINAL_COMMAND_NAMES).size).toBe(TERMINAL_COMMAND_NAMES.length);
    const { context } = createContext();
    for (const name of TERMINAL_COMMAND_NAMES) {
      const result = executeTerminalCommand(name, context);
      expect(textOf(result)).not.toContain(`command not found: ${name}`);
    }
  });
});
