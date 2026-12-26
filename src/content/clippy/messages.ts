import type { AppId } from "@/types/app";

export type ClippyContext = AppId | "desktop";
export type ClippyTrigger = "context" | "click" | "rare" | "event";

export interface ClippyMessage {
  id: string;
  context: ClippyContext | "any";
  trigger: ClippyTrigger;
  text: string;
}

export const NOTEPAD_STORAGE_FULL_MESSAGE: ClippyMessage = {
  id: "notepad-storage-full",
  context: "notepad",
  trigger: "event",
  text: "Remember, you can only keep 3 notes on the desktop. Storage is full, so this new note won't be saved until you delete one.",
};

/** Clippy's response when someone drags a main desktop icon onto the Recycle Bin. */
export function getUndeletableIconMessage(iconId: string, label: string): ClippyMessage {
  if (iconId === "resume") {
    return {
      id: "icon-undeletable-resume",
      context: "desktop",
      trigger: "event",
      text: "You can't delete my resume! Nice try — main icons stay on the desktop. Only saved notes can go in the Recycle Bin.",
    };
  }
  return {
    id: `icon-undeletable-${iconId}`,
    context: "desktop",
    trigger: "event",
    text: `Nice try. "${label}" is a main desktop icon and stays put. Only saved notes can go in the Recycle Bin.`,
  };
}

/**
 * Rule-based personality for Clippy. All messages are local content: no
 * external AI service, no network requests, and no claims about experience
 * beyond Mohsen's resume and profile.
 */
export const clippyMessages: ClippyMessage[] = [
  // Desktop / general
  {
    id: "desktop-welcome",
    context: "desktop",
    trigger: "context",
    text: "Welcome to Mohsen OS 98. Double-click an icon and act like you've done this before.",
  },
  {
    id: "desktop-tip",
    context: "any",
    trigger: "context",
    text: "Tip: the Start menu has everything. Yes, even the things you didn't ask for.",
  },
  {
    id: "desktop-shortcut",
    context: "desktop",
    trigger: "context",
    text: "Press F1 for shortcuts, or just click around until something works. Both are valid.",
  },

  // My Computer
  {
    id: "my-computer-1",
    context: "my-computer",
    trigger: "context",
    text: "Everything in this computer is organised. Unlike my wires.",
  },
  {
    id: "my-computer-2",
    context: "my-computer",
    trigger: "context",
    text: "Double-click a folder. It's like the web, but with more bevels.",
  },

  // About
  {
    id: "about-1",
    context: "about",
    trigger: "context",
    text: "That's me: front-end developer, civil engineer, builder of interfaces.",
  },
  {
    id: "about-2",
    context: "about",
    trigger: "context",
    text: "Next.js, React and TypeScript walk into a portfolio. This is the result.",
  },

  // Experience
  {
    id: "experience-1",
    context: "experience",
    trigger: "context",
    text: "A whole career packed into neat little folders. Recruiters love a clean timeline.",
  },
  {
    id: "experience-2",
    context: "experience",
    trigger: "context",
    text: "100+ reusable components and 100+ complex forms? That's a lot of inputs to keep happy.",
  },

  // Projects
  {
    id: "projects-1",
    context: "projects",
    trigger: "context",
    text: "Looking for bugs? I hear some projects come with free ones!",
  },
  {
    id: "projects-2",
    context: "projects",
    trigger: "context",
    text: "Fabrinow's public website and the panel I designed are linked on its case study. The other platform is still private, so no screenshots there.",
  },

  // Skills
  {
    id: "skills-1",
    context: "skills",
    trigger: "context",
    text: "That's a lot of technologies. Have you tried installing some sleep?",
  },
  {
    id: "skills-2",
    context: "skills",
    trigger: "context",
    text: "No arbitrary percentage bars here. Refreshingly honest. I'd still give them 100%.",
  },

  // Resume
  {
    id: "resume-1",
    context: "resume",
    trigger: "context",
    text: "A resume is just a changelog with better formatting.",
  },
  {
    id: "resume-2",
    context: "resume",
    trigger: "context",
    text: "You can download or print it. Paper is just a very slow display.",
  },

  // Contact
  {
    id: "contact-1",
    context: "contact",
    trigger: "context",
    text: "I'd suggest sending an email. I hear computers are quite good at those.",
  },
  {
    id: "contact-2",
    context: "contact",
    trigger: "context",
    text: "Email, phone and LinkedIn are right there. The message form works too, unless the server forgot its keys.",
  },

  // Control Panel
  {
    id: "control-panel-1",
    context: "control-panel",
    trigger: "context",
    text: "Careful in there. The last person who changed the wallpaper is still admiring it.",
  },
  {
    id: "control-panel-2",
    context: "control-panel",
    trigger: "context",
    text: "You can even turn me off. I'll pretend it doesn't hurt.",
  },

  // Notepad
  NOTEPAD_STORAGE_FULL_MESSAGE,
  {
    id: "notepad-1",
    context: "notepad",
    trigger: "context",
    text: "Write something brilliant. I'll pretend I helped.",
  },
  {
    id: "notepad-2",
    context: "notepad",
    trigger: "context",
    text: "Save often. Up to 3 named notes stay on the desktop; I'll warn you before one can't be saved.",
  },

  // Terminal
  {
    id: "terminal-1",
    context: "terminal",
    trigger: "context",
    text: "Type `help` and pretend you knew that already.",
  },
  {
    id: "terminal-2",
    context: "terminal",
    trigger: "context",
    text: "It's a simulated terminal. `rm -rf` is not going to end well for you here either.",
  },

  // Paint
  {
    id: "paint-1",
    context: "paint",
    trigger: "context",
    text: "Happy little pixels. Bob Ross would approve — if he used a 64×48 canvas.",
  },
  {
    id: "paint-2",
    context: "paint",
    trigger: "context",
    text: "The fill tool is like magic, except when it leaks. Choose your borders wisely.",
  },

  // Minesweeper
  {
    id: "minesweeper-1",
    context: "minesweeper",
    trigger: "context",
    text: "Minesweeper: the only place where clicking randomly is a strategy. It usually isn't.",
  },
  {
    id: "minesweeper-2",
    context: "minesweeper",
    trigger: "context",
    text: "Right-click plants a flag. On touch, use Flag mode. On second thought, maybe don't touch the mines.",
  },

  // Snake
  {
    id: "snake-1",
    context: "snake",
    trigger: "context",
    text: "The snake grows every time it eats. The same cannot be said for my patience.",
  },

  // Help
  {
    id: "help-1",
    context: "help",
    trigger: "context",
    text: "Stuck? That's what F1 is for. I'm mostly here for moral support.",
  },

  // Recycle Bin
  {
    id: "recycle-bin-1",
    context: "recycle-bin",
    trigger: "context",
    text: "Deleted files, one hundred percent real. Okay, mostly jokes.",
  },

  // Secret
  {
    id: "secret-1",
    context: "secret",
    trigger: "context",
    text: "You found the secret room. I won't tell anyone. Probably.",
  },

  // User-triggered clicks
  {
    id: "click-1",
    context: "any",
    trigger: "click",
    text: "Stop poking me. I'm a paperclip, not a button. ...Okay, fine, click again.",
  },
  {
    id: "click-2",
    context: "any",
    trigger: "click",
    text: "Clippy? I prefer 'retro computing assistant with a personality.'",
  },
  {
    id: "click-3",
    context: "any",
    trigger: "click",
    text: "I'm original pixel art, thank you very much. Every pixel is hand-placed.",
  },
  {
    id: "click-4",
    context: "any",
    trigger: "click",
    text: "If you keep clicking, I might start charging consulting fees.",
  },
  {
    id: "click-5",
    context: "any",
    trigger: "click",
    text: "You know the paperclip is mightier than the sword. Mostly because swords can't give tips.",
  },

  // Rare messages
  {
    id: "rare-konami",
    context: "any",
    trigger: "rare",
    text: "Psst. Try the Konami code on the desktop: ↑ ↑ ↓ ↓ ← → ← → B A. I said nothing.",
  },
  {
    id: "rare-terminal",
    context: "any",
    trigger: "rare",
    text: "The terminal accepts `sudo hire-mohsen`. I'm just saying.",
  },
  {
    id: "rare-recycle",
    context: "any",
    trigger: "rare",
    text: "The Recycle Bin isn't empty. It's full of questionable decisions from 1998.",
  },
];
