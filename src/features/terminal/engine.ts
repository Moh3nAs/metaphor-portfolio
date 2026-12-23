import { contactChannels } from "@/content/contact";
import type { EasterEggId } from "@/content/easter-eggs/registry";
import { experience } from "@/content/experience";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";
import { resumeAsset } from "@/content/resume";
import { skillCategories, skills } from "@/content/skills";
import { appMetadata, getAppMeta, isPathForApp } from "@/os/application-registry/metadata";
import type { AppId } from "@/types/app";

export type TerminalTone = "default" | "accent" | "success" | "warning" | "error" | "muted";

export interface TerminalLine {
  text: string;
  tone?: TerminalTone;
}

export interface TerminalContext {
  /** Opens an application at a route; supplied by the Terminal app. */
  openApp: (appId: AppId, path?: string) => void;
  /** Previously executed commands, oldest first. */
  history: readonly string[];
  /** Called when an easter egg is triggered. Returns true the first time. */
  unlock: (eggId: EasterEggId) => boolean;
  /** Injectable clock so date output is deterministic in tests. */
  now?: Date;
}

export interface TerminalResult {
  lines: TerminalLine[];
  /** When true the app clears the scroll-back before appending lines. */
  clear?: boolean;
}

const line = (text: string, tone?: TerminalTone): TerminalLine => (tone ? { text, tone } : { text });

function blank(): TerminalLine {
  return line("");
}

const COFFEE_ART = [
  "      ( (",
  "       ) )",
  "    ........",
  "    |      |]",
  "    \\      /",
  "     `----'",
  "  ~ virtual coffee ~",
];

const OS_ART = [
  "  __  __       _",
  " |  \\/  | ___ | |__  ___  ___ _ __",
  " | |\\/| |/ _ \\| '_ \\/ __|/ _ \\ '_ \\",
  " | |  | | (_) | | | \\__ \\  __/ | | |",
  " |_|  |_|\\___/|_| |_|___/\\___|_| |_|",
  "        O S   9 8",
];

const HELP_SECTIONS: Array<{ title: string; commands: Array<[string, string]> }> = [
  {
    title: "Portfolio",
    commands: [
      ["about", "Who is Mohsen Aslani?"],
      ["experience", "Work history and engineering background"],
      ["projects", "Featured projects and case-study slugs"],
      ["skills", "Technologies grouped by category"],
      ["resume", "Resume summary and PDF location"],
      ["contact", "Contact channels and message form"],
    ],
  },
  {
    title: "Navigation",
    commands: [
      ["open <app> [path]", "Open an application (try: open projects skills)"],
      ["ls", "List every registered application and its route"],
      ["clear", "Clear the terminal screen"],
    ],
  },
  {
    title: "System",
    commands: [
      ["whoami", "Show the current user"],
      ["date", "Show the current date and time"],
      ["echo <text>", "Print text back"],
      ["history", "Show commands entered in this session"],
      ["neofetch", "Display system information"],
      ["help", "Show this help"],
    ],
  },
];

export const TERMINAL_COMMAND_NAMES = [
  "help",
  "about",
  "experience",
  "projects",
  "skills",
  "resume",
  "contact",
  "open",
  "ls",
  "clear",
  "whoami",
  "date",
  "echo",
  "neofetch",
  "history",
  "pwd",
  "exit",
  "coffee",
  "sudo",
] as const;

function commandNotFound(name: string): TerminalResult {
  return {
    lines: [
      line(`mohsen-sh: command not found: ${name}`, "error"),
      line("Type 'help' to see the available commands.", "muted"),
    ],
  };
}

function helpCommand(): TerminalResult {
  const lines: TerminalLine[] = [
    line("Mohsen OS 98 — Mohsen Shell (mohsen-sh 1.0)", "accent"),
    line("A safe, simulated terminal. Commands only read portfolio content.", "muted"),
    blank(),
  ];
  for (const section of HELP_SECTIONS) {
    lines.push(line(section.title.toUpperCase(), "warning"));
    for (const [command, description] of section.commands) {
      lines.push(line(`  ${command.padEnd(22)} ${description}`));
    }
    lines.push(blank());
  }
  lines.push(line("Psst… some commands are undocumented. Try 'coffee' or ask sudo nicely.", "muted"));
  return { lines };
}

function aboutCommand(): TerminalResult {
  return {
    lines: [
      line(`${profile.name} (${profile.persianName})`, "accent"),
      line(`${profile.role} — ${profile.tagline}`),
      blank(),
      ...profile.longBio.map((paragraph) => line(paragraph)),
      blank(),
      line("Interests:", "warning"),
      ...profile.professionalInterests.map((interest) => line(`  • ${interest}`)),
      line("", "muted"),
      line("Run 'open about' for the full profile.", "muted"),
    ],
  };
}

function experienceCommand(): TerminalResult {
  const lines: TerminalLine[] = [line("EXPERIENCE", "accent"), blank()];
  for (const entry of experience) {
    lines.push(line(`${entry.organization} — ${entry.role}`, "warning"));
    lines.push(line(`  ${entry.summary}`));
    for (const highlight of entry.highlights) {
      lines.push(line(`  • ${highlight}`));
    }
    if (entry.technologies.length > 0) {
      lines.push(line(`  Technologies named: ${entry.technologies.join(", ")}`, "muted"));
    }
    lines.push(blank());
  }
  lines.push(line("Dates, company names and role-specific stacks not in the brief are placeholders.", "muted"));
  lines.push(line("Run 'open experience' to browse the records.", "muted"));
  return { lines };
}

function projectsCommand(): TerminalResult {
  const lines: TerminalLine[] = [line("PROJECTS", "accent"), blank()];
  for (const project of projects) {
    lines.push(line(`${project.slug}`, "warning"));
    lines.push(line(`  ${project.name} — ${project.tagline}`));
    lines.push(line(`  Role: ${project.role}`, "muted"));
    lines.push(blank());
  }
  lines.push(line("Open one with: open projects <slug>", "muted"));
  lines.push(line("Both case studies are drafts based on the supplied brief.", "muted"));
  return { lines };
}

function skillsCommand(): TerminalResult {
  const lines: TerminalLine[] = [line("SKILLS", "accent"), blank()];
  for (const category of skillCategories) {
    const names = skills.filter((skill) => skill.category === category.id).map((skill) => skill.name);
    lines.push(line(category.name, "warning"));
    lines.push(line(`  ${names.join(" · ")}`));
    lines.push(blank());
  }
  return { lines };
}

function resumeCommand(): TerminalResult {
  return {
    lines: [
      line("RESUME", "accent"),
      blank(),
      line(profile.shortBio),
      blank(),
      line(`Draft PDF: ${resumeAsset.href}`, "warning"),
      line("Printing the Resume app prints a clean, print-optimised copy.", "muted"),
      line("Run 'open resume' to view, download or print it.", "muted"),
    ],
  };
}

function contactCommand(): TerminalResult {
  const configured = contactChannels.filter((channel) => channel.value !== null);
  const lines: TerminalLine[] = [line("CONTACT", "accent"), blank()];
  if (configured.length === 0) {
    lines.push(line("Direct contact channels are not configured yet in src/content/contact.ts.", "warning"));
    lines.push(line("No email, phone, location or social link has been invented.", "muted"));
  } else {
    for (const channel of configured) {
      lines.push(line(`${channel.label}: ${channel.value ?? ""}`));
    }
  }
  lines.push(blank());
  lines.push(line("Message form: POST /api/contact (validated, rate-limited)."));
  lines.push(line("Delivery requires RESEND_API_KEY, CONTACT_TO_EMAIL and CONTACT_FROM_EMAIL on the server.", "muted"));
  lines.push(line("Run 'open contact' to use the form.", "muted"));
  return { lines };
}

function lsCommand(): TerminalResult {
  const lines: TerminalLine[] = [line("Applications on this computer", "accent"), blank()];
  for (const meta of appMetadata) {
    const hiddenNote = meta.category === "hidden" ? "  (hidden)" : "";
    lines.push(line(`  ${meta.id.padEnd(16)} ${meta.defaultRoute}${hiddenNote}`));
  }
  lines.push(blank());
  lines.push(line("Usage: open <app> [path]", "muted"));
  return { lines };
}

function openCommand(args: string[], context: TerminalContext): TerminalResult {
  const [rawApp, ...rest] = args;
  if (!rawApp) {
    return {
      lines: [
        line("Usage: open <app> [path]", "error"),
        line("Example: open projects industrial-construction-platform", "muted"),
        line("Run 'ls' to list every application.", "muted"),
      ],
    };
  }
  const appId = rawApp.toLowerCase();
  const meta = appMetadata.find((entry) => entry.id === appId);
  if (!meta) {
    return {
      lines: [
        line(`open: unknown application '${rawApp}'`, "error"),
        line("Run 'ls' to list every application.", "muted"),
      ],
    };
  }
  if (meta.category === "hidden") {
    return {
      lines: [
        line(`open: '${meta.id}' is not listed on this computer.`, "error"),
        line("Some rooms only appear to the curious. Keep exploring.", "muted"),
      ],
    };
  }

  let path = meta.defaultRoute;
  const target = rest.join(" ").trim();
  if (target.length > 0) {
    if (target.startsWith("/")) {
      path = target;
    } else if (meta.id === "projects") {
      path = `/projects/${target}`;
    } else {
      path = `${meta.defaultRoute}#${target}`;
    }
  }

  if (!isPathForApp(meta.id, path)) {
    return {
      lines: [
        line(`open: '${target}' is not a valid path for ${meta.name}.`, "error"),
        line(`Try: open ${meta.id}`, "muted"),
      ],
    };
  }
  if (meta.id === "projects" && path.startsWith("/projects/")) {
    const slug = path.slice("/projects/".length);
    const exists = projects.some((project) => project.slug === slug);
    if (!exists) {
      return {
        lines: [
          line(`open: no project with slug '${slug}'.`, "error"),
          ...projects.map((project) => line(`  • ${project.slug}`, "muted")),
        ],
      };
    }
  }

  context.openApp(meta.id, path);
  return {
    lines: [
      line(`Opening ${getAppMeta(meta.id).name} → ${path}`, "success"),
      line("(The window may open behind this terminal — check the taskbar.)", "muted"),
    ],
  };
}

function dateCommand(now: Date): TerminalResult {
  const text = now.toLocaleString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  return { lines: [line(text)] };
}

function neofetchCommand(): TerminalResult {
  const info: TerminalLine[] = [
    line(`${profile.name} @ mohsen-os`, "accent"),
    line("-------------------------", "muted"),
    line(`OS:       Mohsen OS 98 (Windows 98-inspired portfolio)`),
    line(`Role:     ${profile.role}`),
    line("Stack:    Next.js · React · TypeScript · Tailwind CSS"),
    line("Shell:    mohsen-sh 1.0 (safe simulated interpreter)"),
    line("Theme:    Beige Box 98 / Midnight"),
    line("Apps:     16 registered applications"),
    line("Secrets:  4 hidden easter eggs"),
    line(`Education: Master's in Civil Engineering`),
  ];
  const artWidth = Math.max(...OS_ART.map((row) => row.length));
  const rows = Math.max(OS_ART.length, info.length);
  const lines: TerminalLine[] = [];
  for (let index = 0; index < rows; index += 1) {
    const art = (OS_ART[index] ?? "").padEnd(artWidth);
    const text = info[index]?.text ?? "";
    lines.push(line(`${art}   ${text}`, index === 0 ? "accent" : info[index]?.tone));
  }
  return { lines };
}

function historyCommand(history: readonly string[]): TerminalResult {
  if (history.length === 0) {
    return { lines: [line("No commands in history yet.", "muted")] };
  }
  return {
    lines: history.map((entry, index) =>
      line(`${String(index + 1).padStart(3, " ")}  ${entry}`),
    ),
  };
}

function coffeeCommand(newlyUnlocked: boolean): TerminalResult {
  return {
    lines: [
      ...COFFEE_ART.map((row, index) => line(row, index === COFFEE_ART.length - 1 ? "warning" : "accent")),
      blank(),
      line(
        newlyUnlocked
          ? "Coffee Break unlocked. One virtual coffee, brewed by a terminal."
          : "Another virtual coffee? You're going to need a bigger mug.",
        newlyUnlocked ? "success" : "muted",
      ),
    ],
  };
}

function sudoCommand(args: string[], context: TerminalContext): TerminalResult {
  const rest = args.join(" ").toLowerCase().replace(/\s+/g, " ").trim();

  if (rest === "hire-mohsen" || rest === "hire mohsen") {
    const isNew = context.unlock("terminal-sudo");
    return {
      lines: [
        line("[sudo] password for visitor: ********", "muted"),
        line("Permission granted. Recruiting Mohsen Aslani…", "accent"),
        blank(),
        line("  ██████╗ ██╗  ██╗██╗██████╗ ███████╗██████╗ "),
        line("  ██╔══██╗██║  ██║██║██████╔╝██╔════╝██╔══██╗"),
        line("  ██████╔╝███████║██║██████╔╝█████╗  ██║  ██║"),
        line("  ██╔══██╗██╔══██║██║██╔══██╗██╔══╝  ██║  ██║"),
        line("  ██████╔╝██║  ██║██║██║  ██║███████╗██████╔╝"),
        line("  ╚═════╝ ╚═╝  ╚═╝╚═╝╚═╝  ╚═╝╚══════╝╚═════╝ "),
        blank(),
        line("Front-End Developer · Next.js · React · TypeScript", "warning"),
        isNew
          ? line("Secret unlocked: Hired on the Spot.", "success")
          : line("You already hired Mohsen once. He is still available for a chat.", "muted"),
        line("Next step: open contact (or the Resume app for the full profile).", "muted"),
      ],
    };
  }

  if (
    rest === "make-me-coffee" ||
    rest === "make me coffee" ||
    rest === "brew-coffee" ||
    rest === "coffee"
  ) {
    const isNew = context.unlock("terminal-coffee");
    return {
      lines: [
        line("[sudo] password for visitor: ********", "muted"),
        ...coffeeCommand(isNew).lines,
      ],
    };
  }

  if (rest.length === 0) {
    return {
      lines: [
        line("usage: sudo <command>", "error"),
        line("This terminal is a simulation. It cannot run real system commands.", "muted"),
      ],
    };
  }

  return {
    lines: [
      line(`sudo: ${rest}: command not permitted in this simulated terminal.`, "error"),
      line("Nothing was executed. (Try 'sudo hire-mohsen' or 'coffee'.)", "muted"),
    ],
  };
}

/**
 * Executes one line of terminal input against static portfolio content. The
 * interpreter is intentionally whitelist-based: anything it does not know is
 * reported as "command not found" and never reaches a shell, evaluator or
 * filesystem.
 */
export function executeTerminalCommand(input: string, context: TerminalContext): TerminalResult {
  const trimmed = input.trim();
  if (trimmed.length === 0) return { lines: [] };

  const tokens = trimmed.split(/\s+/);
  const command = (tokens[0] ?? "").toLowerCase();
  const args = tokens.slice(1);
  const now = context.now ?? new Date();

  switch (command) {
    case "help":
    case "?":
      return helpCommand();
    case "about":
      return aboutCommand();
    case "experience":
      return experienceCommand();
    case "projects":
      return projectsCommand();
    case "skills":
      return skillsCommand();
    case "resume":
      return resumeCommand();
    case "contact":
      return contactCommand();
    case "open":
      return openCommand(args, context);
    case "ls":
    case "dir":
      return lsCommand();
    case "clear":
    case "cls":
      return { lines: [], clear: true };
    case "whoami":
      return { lines: [line("visitor — curious explorer with excellent taste in portfolios")] };
    case "pwd":
      return { lines: [line("/home/visitor/portfolio")] };
    case "date":
      return dateCommand(now);
    case "echo":
      return { lines: [line(args.join(" "))] };
    case "neofetch":
      return neofetchCommand();
    case "history":
      return historyCommand(context.history);
    case "exit":
    case "logout":
      return {
        lines: [line("There is no exit from a good portfolio. Try closing the window instead.", "warning")],
      };
    case "coffee": {
      const isNew = context.unlock("terminal-coffee");
      return { lines: coffeeCommand(isNew).lines };
    }
    case "sudo":
      return sudoCommand(args, context);
    default:
      if (command === "hi" || command === "hello") {
        return {
          lines: [
            line(`Hello! I'm ${profile.name}'s portfolio terminal. Type 'help' to look around.`, "accent"),
          ],
        };
      }
      return commandNotFound(tokens[0] ?? command);
  }
}
