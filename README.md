<h1 align="center">Mohsen OS 98</h1>

<p align="center">
  <strong>A Windows 98-inspired personal portfolio operating system for Mohsen Aslani.</strong><br />
  Not a portfolio website with retro styling — an interactive desktop environment that happens to be a portfolio.
</p>

<p align="center">
  <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white" alt="Next.js 16" /></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19" /></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white" alt="TypeScript strict" /></a>
  <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" /></a>
  <a href="https://vitest.dev/"><img src="https://img.shields.io/badge/Vitest-unit_%26_component-6E9F18?logo=vitest&logoColor=white" alt="Vitest" /></a>
  <a href="https://playwright.dev/"><img src="https://img.shields.io/badge/Playwright-end--to--end-2EAD33?logo=playwright&logoColor=white" alt="Playwright" /></a>
</p>

<p align="center">
  <img src="public/images/og-cover.png" alt="Mohsen OS 98 desktop preview" width="100%" />
</p>

---

## Overview

Mohsen OS 98 is a fully interactive, Windows 98-inspired desktop portfolio. It boots, opens windows, runs games, saves named notes as desktop icons and stores desktop preferences, and keeps real URLs in sync with everything you do.

The same routes also render crawlable, server-rendered portfolio pages underneath the OS for search engines, no-JavaScript visitors and printing.

### Highlights

- **A real window manager** — dragging, resizing, maximizing, minimizing, z-ordering, focus restoration, keyboard window movement, singleton app windows and per-window Back / Forward / Refresh history. The default window limit is **8**, configurable from **3 to 12**.
- **An authentic shell** — boot sequence, grid-snapping desktop icons with overlap rejection, taskbar, Start menu with aligned submenus, clock, shutdown and Web Audio system sounds.
- **16 registered applications** — portfolio pages, Notepad, Paint, Terminal, Minesweeper, Snake, Control Panel, My Computer, Recycle Bin, Help and the hidden Secret room.
- **Direct URLs for every app** — refreshing keeps the open window; browser back and forward stay synchronized with window history.
- **Mobile shell** — below 768px wide, routes open in a touch full-screen shell with a launcher, independently scrolling app views, a dismissible "Best experienced on desktop" tip and a reserved bottom band for the dock and Clippy.
- **Touch controls** — coarse-pointer devices get finger-sized buttons, inputs and mobile header controls. Snake can be steered by swiping directly on the board, and Minesweeper switches to larger cells with Flag mode for touch.
- **SEO and no-JavaScript fallback** — server-rendered portfolio pages, unique metadata, JSON-LD, sitemap, robots, 404 handling and a print-ready resume.
- **Accessibility** — keyboard navigation, focus management, semantic roles, visible focus rings, reduced-motion support, high-contrast mode and larger text.
- **Resume-backed content** — profile, experience, education, skills and contact details come from Mohsen's resume. Projects with public links show them (Fabrinow's website and the panel I designed); unreleased products clearly explain why screenshots and public links are unavailable instead of inventing them.

**Jump to:** [Tech stack](#tech-stack) · [Quick start](#quick-start) · [Environment variables](#environment-variables) · [Routes and applications](#routes-and-applications) · [Architecture](#architecture) · [Extending the OS](#extending-the-os) · [Testing](#testing) · [Deployment](#deployment)

---

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, React 19) |
| Language | TypeScript (strict, `noUncheckedIndexedAccess`) |
| Styling | Tailwind CSS v4 + hand-written retro chrome in `src/app/globals.css` |
| State | Zustand (one store per responsibility) |
| Validation | Zod (contact form, persisted state) |
| Animation | CSS transitions/keyframes honoring reduced-motion preferences |
| Icons | Original generated pixel-art SVGs (`public/images/icons`) + Lucide for UI glyphs |
| Tests | Vitest + Testing Library (unit/component), Playwright (end-to-end) |

No analytics or tracking is included, and no secrets are shipped to the client. Fonts (Silkscreen and Vazirmatn) are loaded through `next/font`.

---

## Quick start

**Requirements:** Node.js 20.9+ (built and tested on Node 26), npm, and — for the Playwright suite — an installed Chrome or Edge browser (see [End-to-end tests](#end-to-end-tests)).

```bash
npm install
npm run dev          # http://localhost:3000
```

Production:

```bash
npm run build
npm run start -- -p 3100
```

On first visit the boot screen plays once per browser; **Skip intro** jumps straight to the desktop. After that the OS opens directly on the desktop.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Next.js development server |
| `npm run build` / `npm run start` | Production build and server |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint (Next.js core-web-vitals + TypeScript rules) |
| `npm test` | Vitest unit and component tests (`src/**/*.test.{ts,tsx}`) |
| `npm run test:watch` | Vitest watch mode |
| `npm run test:e2e` | Playwright end-to-end suite (`e2e/`) |
| `npm run preview` | Builds the Cloudflare Workers bundle and serves it locally with Wrangler |
| `npm run deploy` | Builds and deploys the portfolio to Cloudflare Workers |
| `npm run upload` | Builds and uploads a new Worker version without deploying it |
| `npm run assets:generate` | Regenerates pixel-art icons, wallpapers, OG cover SVG and favicon |
| `npm run assets:documents` | Regenerates `public/images/og-cover.png` and `public/resume/mohsen-aslani-resume.pdf` from a running production server |

---

## Environment variables

Copy `.env.example` to `.env.local`. None of these are required to run or test the site.

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public (build time) | Canonical origin for metadata, Open Graph, sitemap, robots and JSON-LD. Defaults to `https://mohsen-aslani.example` until the final deployment domain is set. Set the real domain before `npm run deploy` and redeploy whenever it changes. |
| `RESEND_API_KEY` | Server only (runtime) | Resend API key used by `POST /api/contact` |
| `CONTACT_TO_EMAIL` | Server only (runtime) | Destination address for contact messages |
| `CONTACT_FROM_EMAIL` | Server only (runtime) | Verified sender address for Resend |

Locally these are read from `.env.local` by both `next dev`/`next start` and `npm run preview`. On Cloudflare Workers the three Resend variables must be Worker secrets (see [Deployment](#deployment)); they are read at runtime. `NEXT_PUBLIC_SITE_URL` is inlined into the static build and must be present when `npm run deploy` builds.

**Contact delivery is intentionally explicit.** If the three Resend variables are missing, the contact form still validates in the browser and on the server, and the API returns `503 { code: "not_configured" }`. The UI reports that the message was **not** sent. No message is ever reported as delivered unless the email provider accepted it.

Optional `E2E_BASE_URL` skips Playwright's managed web server and runs the suite against an already running deployment. `CHROME_PATH` overrides browser discovery for Playwright and the document generator.

---

## Routes and applications

Every application has a real, direct-loadable URL. Visiting it on desktop opens (or focuses) the matching window; refreshing keeps it; browser back/forward stays in sync with window history. On screens narrower than 768px the same URLs render inside the full-screen mobile shell instead.

| Route | Application | Start menu | Notes |
| --- | --- | --- | --- |
| `/` | Desktop | — | Taskbar, icons, Start menu |
| `/about` | About Me | Programs | Profile, philosophy, background |
| `/experience` | Experience | Programs | Company records from the resume |
| `/projects` | Projects | Programs | Project folder explorer |
| `/projects/[slug]` | Projects | Programs | Case-study detail view with honest release status |
| `/skills` | Skills | Programs | Installed-component view of skills |
| `/resume` | Resume | Programs | Structured resume, print view, PDF download (`/resume/mohsen-aslani-resume.pdf`) |
| `/contact` | Contact | Programs | Direct contact channels + validated form |
| `/my-computer` | My Computer | Programs | Filesystem-style launcher for portfolio apps |
| `/control-panel` | Control Panel | Settings | Wallpaper, theme, motion, text size, contrast, sound, Clippy, window limit |
| `/notepad` | Notepad | Accessories | Named notes saved as desktop icons (up to 3), `.txt` download |
| `/terminal` | Terminal | Accessories | Safe simulated shell with content-backed commands |
| `/paint` | Paint | Accessories | Pixel-art editor with PNG export |
| `/help` | Help | Main menu (also F1) | Shortcuts and tips generated from the shortcut registry |
| `/recycle-bin` | Recycle Bin | — | Hidden playful app (not in Start menu/search/terminal `open`) |
| `/secret` | Secret | — | Easter-egg room; `noindex`, disallowed in robots, excluded from sitemap |
| `/games/minesweeper` | Minesweeper | Games | Three difficulties, keyboard grid, best times (local) |
| `/games/snake` | Snake | Games | Keyboard, swipe and on-screen controls, best scores (local) |

Unmatched URLs return HTTP 404 with a server-rendered fallback page and, with JavaScript, a retro "Windows cannot find …" dialog offering a way back to the desktop.

---

## Architecture

```text
src/
  app/                 Next.js App Router: one page per application route + API + sitemap/robots
  apps/                The 16 application components (about, projects, minesweeper, …)
  components/          Shared UI: taskbar, Start menu, dialogs, desktop, file explorer, SEO pages
  config/              Site config, wallpapers, desktop icon definitions
  content/             Typed portfolio content (profile, experience, projects, skills, resume, …)
  features/            Pure logic shared by apps: contact schema/rate limit, game engines, storage,
                       clippy engine, search, persistence, mobile desktop-tip state
  hooks/               Small shared React hooks
  lib/                 Utilities (SEO helpers, class names, etc.)
  os/                  OS infrastructure
    application-registry/  Application metadata + component bindings
    desktop/               Desktop launcher (open/focus/close/navigate + URL sync)
    mobile/                Touch full-screen shell for < 768px viewports
    runtime/               App runtime context, error boundary, reset hooks
    shell/                 Root OS shell: boot, desktop, shutdown, hydration
    shortcuts/             Central keyboard shortcut registry and listener
    sound/                 Synthesized Web Audio system sounds
    window-manager/        Window store, window UI, window layer
  stores/              Zustand stores: settings, desktop, clippy, notifications
  types/               Shared types
  test/                Vitest setup
e2e/                   Playwright specs and helpers
scripts/               Deterministic asset generators
public/                Generated icons, wallpapers, OG image and resume PDF
```

### Separation of concerns

- **Window infrastructure** (`src/os/window-manager`) owns dragging, resizing, focus, z-index, minimize/maximize, focus restoration, keyboard window movement and URL history. Applications never reimplement these.
- **Applications** are registered through `src/os/application-registry`. Each app defines its metadata (`metadata.ts`) and its component binding (`registry.tsx`). The window manager, taskbar, Start menu, search, terminal and mobile shell all read that registry.
- **Content** lives in `src/content/*` and never imports UI components. Apps read content through typed models.
- **Persisted stores** validate values read from `localStorage` (via Zod) and ignore malformed or outdated data instead of crashing.
- **Shared UI** does not import specific applications.
- **Repository conventions** and engineering rules are documented in [`AGENTS.md`](AGENTS.md).

### Window manager and shell behaviour

- **Singleton windows** are keyed by `appId`. Re-opening an app focuses its existing window.
- **Window limits** default to **8** open windows, configurable from Control Panel between **3 and 12**. Reaching the limit opens a "Window limit reached" dialog that asks which existing window to close; nothing fails silently or duplicates.
- **Bounds** are clamped inside the visible desktop area, and windows remember their previous bounds across maximize/restore.
- **Focus and z-order** are centrally managed; closing an active window focuses the next one and restores keyboard focus. The taskbar mirrors the stack, active state and minimized state.
- **Per-window history** gives every window Back / Forward / Refresh controls synchronized with browser history.
- **Keyboard window control** — focus the title bar to move with arrows, resize with `Shift+Arrows`, maximize with `Enter`, or `Tab` to the window controls. Global shortcuts avoid OS-reserved combinations such as `Ctrl+Esc`, `Alt+Tab` and `Alt+F4`.
- **Desktop icon grid** — icons snap to grid cells and positions persist in `localStorage`. Dropping an icon on an occupied cell is rejected and it returns to its previous cell. Dragging a saved Notepad note onto the Recycle Bin deletes it after confirmation; main icons refuse deletion and Clippy jokes about anyone trying to recycle the resume. With an icon focused, `Ctrl+Arrows` move it one grid cell.
- **No document scrolling while the OS is active.** `html[data-os-active]` locks document overflow; application panes (`.app-scroll`, file explorers, terminal screens, Start menu, mobile views) scroll internally with retro scrollbars. With JavaScript disabled, the `#seo-fallback` pages scroll normally.
- **Start menu submenus** open to the right with their first row level with the hovered or focused parent item (Programs, Games, Accessories, Settings). They slide up only if they would cross the taskbar and scroll internally on unusually short viewports; submenu rows stay compact and single-line so the longest list fits beside its parent.
- **Mobile shell** (under 768px): a dismissible "Best experienced on desktop" tip sits above the app view until dismissed (persisted in `localStorage`), the dock and Clippy live in a reserved bottom band so they never cover app controls or scrollbars, and the full-screen app area scrolls independently of the page.

---

## Extending the OS

### Adding a new application

1. Add its `AppId` (and icon name, if new) in `src/types/app.ts`.
2. Add its metadata entry in `src/os/application-registry/metadata.ts` (`name`, `defaultRoute`, `routes`, default/min/max size, category, resizable, lifecycle, `showInStartMenu`).
3. Create the component in `src/apps/<id>/` and bind it in `src/os/application-registry/registry.tsx`.
4. Add any content under `src/content/` rather than hard-coding it in JSX.
5. Add a route page `src/app/<route>/page.tsx` that renders the server-rendered `SeoPage` fallback and `buildPageMetadata(...)`.
6. Add a Start menu entry in `src/components/taskbar/StartMenu.tsx` if it should appear there, and a desktop icon in `src/config/desktop-icons.ts` if wanted.
7. Add the route to `src/app/sitemap.ts` (unless hidden).
8. Generate an icon via `scripts/generate-assets.mjs` (`npm run assets:generate`) if the app needs a new pixel icon.

The window manager never needs to change.

### Adding a game

- **Minesweeper**: pure engine in `src/features/minesweeper/engine.ts`; best times persisted by `best-times.ts`. Board cells, flags, mines and the face use hand-built crisp pixel sprites (`src/apps/minesweeper/PixelSprites.tsx`) instead of modern stroke icons.
- **Snake**: engine in `src/features/snake/`; scores persisted locally.
- New games follow the same application-registration steps; add metadata/tips to `src/content/games/metadata.ts` and register their shortcuts in `src/os/shortcuts/registry.ts` so Help documents them.

### Adding a wallpaper

Add an entry to `src/config/wallpapers.ts` (`id`, `name`, `description`, `src`, `fallback`), place the image in `public/images/wallpapers/`, extend `WallpaperId`, and (optionally) add a generator to `scripts/generate-assets.mjs`. Control Panel reads the list automatically.

### Terminal

The terminal is an application-specific, safe command interpreter (`src/features/terminal/engine.ts`). It never evaluates JavaScript, never touches the real filesystem and never opens hidden apps via `open`. Commands include `help`, `ls`, `whoami`, `about`, `projects`, `skills`, `resume`, `contact`, `open <app> [path]`, `date`, `neofetch`, `history`, `clear` and playful extras. All responses come from portfolio content.

### Easter eggs and Clippy

- Easter eggs are registered in `src/content/easter-eggs/registry.ts`; unlock logic lives in `src/features/easter-eggs/`. Unlock progress is persisted in the desktop store.
- The Konami code on the desktop unlocks the hidden **Secret** icon (11 desktop icons initially, 12 after unlocking). The terminal has its own playful extras. Secret is never listed in the Start menu, search or terminal `open`.
- Clippy messages live in `src/content/clippy/messages.ts`; frequency (rare / normal / chatty) and on/off are persisted settings. Clippy never blocks interactions and respects reduced motion.

### Internationalization

The interface is currently **English-only**. Persian/RTL is not implemented; Control Panel states this explicitly instead of showing a fake language switch. Content uses stable IDs and the layout already sets language/direction attributes on Persian name snippets so a future locale layer can be added without changing window or app architecture.

---

## Content status

All professional information lives in `src/content/`:

| File | Contents |
| --- | --- |
| `profile.ts` | Name, role, bio, Persian name, portrait path/alt, location and interests |
| `experience.ts` | Company records, periods, highlights and named technologies from the resume |
| `projects.ts` | Case studies (`slug`, name, summary, problem, features, challenges, solutions) |
| `skills.ts` | Skill groups and levels/labels |
| `education.ts` | Education entries and languages |
| `resume.ts` | Print/PDF resume structure composed from the above |
| `contact.ts` | Public contact channels and form copy |
| `clippy/messages.ts` | Clippy lines |
| `easter-eggs/registry.ts` | Easter-egg definitions and Konami sequence |
| `games/metadata.ts` | Game metadata |

### Current content notes

- Contact channels (email, phone, Tehran location, LinkedIn and GitHub) are published in `src/content/contact.ts` and shown in the Contact app, contact page and resume.
- Profile location, personal interests, experience, education and languages are populated from the supplied resume and details.
- Both featured project case studies are published from resume facts. Fabrinow links to its public website (`https://fabrinow.com/`) and the panel I designed (`https://app.fabrinow.com/`). The organizational automation platform has not been publicly released, so it shows no screenshots, public demo or source links; the UI explains this instead of inventing media.
- Email delivery requires the three Resend environment variables. Until they are set, the contact form validates normally and honestly reports that delivery is not configured instead of claiming a message was sent.
- Notepad keeps up to **3 named notes** in `localStorage` (`mohsen-os:notepad:v2`, max 100,000 characters each) and shows each saved note as a desktop icon. Opening Notepad starts a blank draft; Save (`Ctrl+S`) asks for a unique name and saves it to the desktop. If three notes already exist, Clippy warns that storage is full and a new note cannot be saved until one is deleted. Notes can be deleted from Notepad, from the desktop icon context menu, or by dragging the note icon onto the Recycle Bin (with confirmation). Main desktop icons cannot be deleted.

The resume PDF is generated from `/resume`; regenerate it with `npm run assets:documents` (against a running production server) after editing resume content. The production domain still needs to be set through `NEXT_PUBLIC_SITE_URL` before deployment.

---

## SEO, SSR and accessibility

- Each route exports `buildPageMetadata(...)` for unique titles, descriptions, canonical URLs and Open Graph/Twitter metadata. The root layout adds JSON-LD (`Person`/`WebSite`) and site metadata.
- Every page renders a server-side `SeoPage` inside `#seo-fallback`. While the OS shell is active the fallback is `inert`, `aria-hidden` and hidden via CSS; with JavaScript disabled (or for crawlers reading HTML) it remains the page content. `@media print` prints only the fallback resume.
- `sitemap.xml` lists public routes and project pages and omits `/secret`; `robots.txt` allows `/` and disallows `/api/` and `/secret`.
- 404 pages return real HTTP 404 responses and keep useful navigation links.
- Dialog focus trapping/restoration, semantic roles for menus/trees/grids, visible focus rings, reduced-motion support, high-contrast and large-text modes, and keyboard-only operation are built into shared components. The Help app documents every shortcut from the same registry used by the code.

---

## Testing

### Unit and component tests

```bash
npm test
```

Vitest (jsdom) covers window-manager state transitions, navigation history, application registry, persistence, settings/desktop/clippy stores, contact schema, rate limiter and API route, terminal engine, Minesweeper/Snake/Paint engines, Notepad storage and editor behavior (named notes, 3-note limit, Clippy warning, delete), best times, recycle-bin relics, search, shortcuts registry, SEO helpers, metadata, easter-egg unlock logic and hooks, the mobile desktop-tip preference, plus component tests for StartMenu, SearchDialog, ContactApp and routing/sitemap endpoints.

### End-to-end tests

```bash
npm run build
npm run test:e2e
```

`playwright.config.ts`:

- Looks for an installed Chrome/Edge (`CHROME_PATH` or standard install paths) and falls back to Playwright's bundled Chromium. This avoids Playwright's browser download, which is blocked in some environments.
- Starts a fresh production server on port **3101** with `RESEND_API_KEY`, `CONTACT_TO_EMAIL` and `CONTACT_FROM_EMAIL` blanked for the test process, so the suite never sends real email even when `.env.local` is configured. Stop anything already listening on port 3101 before running. Set `E2E_BASE_URL` to test another running deployment (the unconfigured-delivery assertion is skipped because an external server may be configured).
- Runs one worker with a fresh browser context per test, so `localStorage` starts clean.
- Specs cover boot/desktop, no-document-scroll, desktop icons/URL sync, focus/minimize/restore/close, drag, resize, maximize, internal window scrolling, window limit dialog, Start menu submenu alignment and keyboard navigation, direct app URLs, per-window and browser history, 404/unknown-route dialog, Notepad named desktop notes (save, reopen, 3-note limit with Clippy, delete, drag to Recycle Bin), desktop icon grid snapping and overlap rejection, Terminal, Konami + Secret, Minesweeper pixel sprites, Paint PNG export, contact form/API outcomes, SSR/no-JS fallback, SEO endpoints/metadata/headers and the mobile shell (launcher, internal scrolling, reserved Clippy/dock band and the desktop tip).

### Notes

- The contact API rate-limits **5 POSTs per 10 minutes per client** (in memory, per server process). The e2e contact specs make 4 POSTs. The managed test server starts fresh for every run, which resets the limiter; if you reuse a server through `E2E_BASE_URL`, restart it before re-running the contact specs within 10 minutes.
- `scripts/generate-documents.mjs` and the Playwright config use the same installed-browser discovery.
- Generated report folders (`playwright-report/`, `test-results/`) are git-ignored.

---

## Assets

- `npm run assets:generate` rebuilds the deterministic pixel-art SVGs: app icons (`public/images/icons/*.svg`), wallpapers, OG cover SVG and `src/app/icon.svg`. Running it overwrites those files — commit intentional visual changes. The supplied About Me portrait (`public/images/about-portrait.webp`) is not generated by this script and is left untouched.
- `npm run assets:documents` (requires a production server at `http://127.0.0.1:3100`, or `ASSET_BASE_URL`) rasterizes `og-cover.svg` into `public/images/og-cover.png` and prints `/resume` to `public/resume/mohsen-aslani-resume.pdf` using local Chrome. Set `CHROME_PATH` if Chrome is elsewhere.

---

## Deployment

The portfolio deploys to **Cloudflare Workers** through [`@opennextjs/cloudflare`](https://opennext.js.org/cloudflare) (OpenNext). The committed configuration consists of:

- `wrangler.jsonc` — Worker name (`mohsen-os-98`), compatibility date and flags, static asset binding, the self-reference service binding and `keep_vars: true` so dashboard/Worker secrets survive later deployments.
- `open-next.config.ts` — default Cloudflare config. The site is static/SSG with no ISR or on-demand revalidation, so no R2 incremental cache or image binding is configured (all `next/image` usages are `unoptimized`).
- `public/_headers` — immutable long-lived caching for hashed `/_next/static/*` files served by Workers Static Assets.
- `next.config.ts` — calls `initOpenNextCloudflareForDev()` for local development.
- `.env.example` — documents the environment variables; real values never belong in git.

### First deploy

1. Authenticate Wrangler with the Cloudflare account that owns the Worker:
   ```bash
   npx wrangler login
   ```
2. Build and deploy:
   ```bash
   $env:NEXT_PUBLIC_SITE_URL = "https://your-final-origin.example"   # PowerShell; use the real origin
   npm run deploy
   ```
   The first deploy creates the `mohsen-os-98` Worker and exposes it at `https://mohsen-os-98.<your-subdomain>.workers.dev`.
3. Set the runtime secrets for contact delivery:
   ```bash
   npx wrangler secret put RESEND_API_KEY
   npx wrangler secret put CONTACT_TO_EMAIL
   npx wrangler secret put CONTACT_FROM_EMAIL
   ```
   Without these, `POST /api/contact` returns `503 { code: "not_configured" }` and the UI states the message was not sent.
4. After adding a custom domain in Cloudflare (Workers & Pages → the Worker → Settings → Domains & Routes), set `NEXT_PUBLIC_SITE_URL` to that origin and run `npm run deploy` again so metadata, sitemap and JSON-LD use it.

Local checks before deploying:

```bash
npm run preview        # builds the Worker and serves it with Wrangler on http://localhost:8787
```

### Notes and caveats

- OpenNext prints a compatibility warning on Windows. The build works locally, but if you hit runtime/build issues on Windows, build under WSL or connect the repository to Cloudflare Workers Builds.
- With Workers Builds, set `NEXT_PUBLIC_SITE_URL` and the runtime variables in the dashboard's build/runtime settings; set the Resend variables as secrets.
- The contact API rate limit (5 POSTs per 10 minutes per client) is held in process memory. On Workers each isolate keeps its own counter, so it is best-effort rather than global; add a Cloudflare WAF rate-limiting rule if stricter abuse protection is needed.
- `public/_headers` only applies to static assets served directly by Workers Static Assets; HTML, API routes and security headers from `next.config.ts` run through the Worker.
- No analytics, tracking or secrets are shipped to the client. Notes, settings, best times and unlock progress stay in `localStorage`.

---

<p align="center"><sub>Built with care for the Windows 98 era — no tracking, no fake features.</sub></p>
