# AGENTS.md

## Personal OS Portfolio — Engineering Standards & Agent Instructions

This file defines mandatory engineering standards, architectural constraints, development practices, and quality requirements for this repository.

These instructions apply to every implementation, modification, refactoring, and debugging task.

Quality, maintainability, accessibility, and correctness take priority over implementation speed.

## 1. PROJECT IDENTITY

### 1.1 Overview

Build a fully functional, Windows 98-inspired personal portfolio operating system for Mohsen Aslani.

This is not a conventional portfolio website with retro styling.

It is an interactive desktop environment containing professional portfolio applications, utilities, games, pixel-art experiences, and easter eggs.

The experience must combine:

- Authentic retro-computing aesthetics.
- Original pixel-art design.
- Professional portfolio presentation.
- Functional desktop interactions.
- Reusable application architecture.
- Excellent accessibility.
- Strong SEO.
- High performance.
- Maintainable and scalable code.

### 1.2 Primary audience

- Recruiters.
- Hiring managers.
- Technical leads.
- Developers.
- Potential collaborators.

Professional information must always remain easy to discover.

Never sacrifice usability for decorative interactions.

## 2. NON-NEGOTIABLE ENGINEERING RULES

The following rules are mandatory.

### 2.1 TypeScript

- TypeScript strict mode must remain enabled.
- Never use `any`.
- Never introduce `@ts-ignore`.
- Never introduce `@ts-nocheck`.
- Never use `@ts-expect-error` without a specific documented justification.
- Never use unsafe type assertions merely to silence compiler errors.
- Never use `as any`.
- Never use `as unknown as SomeType` to bypass type checking.
- Never use non-null assertions (`!`) to hide potentially undefined values without a proven invariant.
- Never use `Function` or untyped callback signatures when a specific function type is available.
- Never use `Object` as a substitute for a proper object type.
- Never use `{}` as a general-purpose data type.
- Prefer `unknown` over `any` when handling genuinely unknown external data.
- Narrow `unknown` values through type guards and validation.
- Explicitly type public APIs, component props, store interfaces, and complex function boundaries.
- Allow TypeScript inference for straightforward local variables.

If a type is difficult to express, improve the type design instead of bypassing it.

### 2.2 Error handling

- Never silently swallow errors.
- Never use empty catch blocks.
- Never return fake success values after failed operations.
- Never hide errors through excessive optional chaining.
- Handle expected failures explicitly.
- Provide useful error messages.
- Use error boundaries for appropriate application-level failures.
- Validate external and persisted data before trusting it.
- Log errors appropriately without exposing sensitive information.

### 2.3 Code integrity

Strictly prohibit:

- Dead code.
- Unused imports.
- Unused variables.
- Unreachable branches.
- Duplicate implementations.
- Unnecessary abstractions.
- Magic numbers without explanation.
- Arbitrary timeouts used to fix race conditions.
- Global mutable state.
- Uncontrolled DOM manipulation.
- Direct modification of framework-managed state.
- Unnecessary dependencies.
- Hardcoded secrets.
- Placeholder functionality presented as completed functionality.

Do not comment out broken code as a substitute for fixing or removing it.

Do not add speculative code for hypothetical future requirements.

### 2.4 No fake implementations

Never create:

- Buttons without real actions.
- Links without valid destinations.
- Fake loading indicators.
- Non-functional settings.
- Decorative controls that appear interactive.
- Fake form submissions.
- Fake download actions.
- Simulated success notifications for failed operations.

If a feature is not implemented, clearly identify it as unfinished.

## 3. TECHNOLOGY AND FRAMEWORK RULES

### 3.1 Core stack

Use:

- Next.js App Router.
- React.
- TypeScript.
- Tailwind CSS.
- Zustand.
- Motion for animations where appropriate.
- Zod for runtime validation where appropriate.
- Vitest.
- Playwright.

Use compatible stable versions.

Do not upgrade major dependencies without evaluating compatibility and documenting the reason.

Do not install packages when native platform or existing project functionality is sufficient.

### 3.2 Next.js rules

- Follow App Router conventions.
- Prefer Server Components by default.
- Use Client Components only when browser-side interactivity is necessary.
- Keep client component boundaries as small as practical.
- Never add `"use client"` to an entire page just because one component needs interactivity.
- Use appropriate loading and error boundaries.
- Use Next.js navigation APIs rather than manually manipulating browser history.
- Use the Metadata API for SEO.
- Use `next/image` appropriately.
- Use server-side rendering for important portfolio content.
- Avoid unnecessary API routes.
- Never expose private environment variables to client components.
- Never use deprecated Next.js patterns when a supported modern alternative exists.

### 3.3 React rules

- Follow the Rules of Hooks.
- Never call hooks conditionally.
- Never call hooks inside loops or nested functions.
- Never use array indices as keys when stable identifiers are available.
- Never mutate React state directly.
- Never use effects to derive values that can be calculated during rendering.
- Avoid effects for event-driven operations.
- Avoid unnecessary re-renders.
- Use memoization only when it provides a measurable or meaningful benefit.
- Keep components focused and composable.
- Avoid deeply nested component definitions.
- Avoid creating components inside render functions unnecessarily.

## 4. ARCHITECTURE RULES

### 4.1 Separation of concerns

Maintain clear separation between:

- Operating system infrastructure.
- Window management.
- Application registry.
- Individual applications.
- Portfolio content.
- Shared UI components.
- Global state.
- Utilities and services.
- Design system.
- Routing and navigation.

Do not mix unrelated responsibilities.

### 4.2 Application architecture

Every application must use the centralized application registry.

Applications must not independently implement:

- Window dragging.
- Window resizing.
- Window focus.
- Z-index management.
- Minimize behavior.
- Maximize behavior.
- Taskbar registration.
- Global keyboard shortcuts.

These responsibilities belong to shared OS infrastructure.

Each application should define typed metadata, its component entry point, supported routes, and window configuration.

Adding an application should not require modifying the internal window manager.

### 4.3 Reusable components

Build components through composition.

Avoid creating components that are:

- Too generic to understand.
- Overly configurable without a real requirement.
- Responsible for multiple unrelated concerns.
- Tightly coupled to a single application unnecessarily.

Use clear component boundaries.

Prefer explicit props over hidden global dependencies.

Shared components must have consistent behavior and appearance.

### 4.4 Dependency direction

Maintain a predictable dependency structure.

- Shared UI must not depend on specific portfolio applications.
- OS infrastructure must not depend on individual application implementations.
- Applications may consume shared OS services.
- Content files must not depend on UI components.
- Utility functions should remain independent of presentation.
- Avoid circular dependencies.

Use dependency injection or well-defined interfaces when infrastructure needs application-specific behavior.

## 5. STATE MANAGEMENT RULES

Use Zustand for appropriate global operating system state.

Separate stores according to responsibilities.

Suggested stores:

- `WindowStore`.
- `DesktopStore`.
- `SettingsStore`.
- `NavigationStore`.
- `NotificationStore`.
- `ClippyStore`.

Rules:

- Do not create one giant global store.
- Do not store derived values unnecessarily.
- Do not duplicate the same state across multiple stores.
- Use selectors to limit unnecessary subscriptions.
- Keep actions and state transitions predictable.
- Avoid components directly modifying unrelated store internals.
- Use immutable state updates.
- Persist only appropriate data.
- Validate persisted values before using them.
- Handle missing, malformed, and outdated persisted data safely.

Use component-local state for isolated application interactions.

Do not put every state variable into Zustand.

## 6. WINDOW MANAGER RULES

The window manager is core infrastructure and must be treated accordingly.

It must provide consistent behavior for all applications.

Required capabilities:

- Opening and closing windows.
- Minimizing and restoring.
- Maximizing and restoring.
- Dragging.
- Resizing.
- Focus management.
- Z-index management.
- Active window tracking.
- Taskbar synchronization.
- Independent application state.
- Navigation history.
- Configurable window limits.

Rules:

- Window state transitions must be deterministic.
- Every window must have a stable unique identifier.
- Focus must be managed centrally.
- Closing a window must clean up associated resources.
- Minimized windows must preserve application state.
- Maximized windows must preserve their previous dimensions and position.
- Window interactions must not create duplicate instances unintentionally.
- Prevent windows from becoming inaccessible outside the viewport.
- Avoid race conditions during rapid window interactions.
- Do not use arbitrary `setTimeout` calls to synchronize window state.
- Keep window management independent from application content.

Use a clearly defined state machine or equivalent explicit state transition model where appropriate.

## 7. ROUTING AND NAVIGATION RULES

Each portfolio application must have a meaningful URL.

Requirements:

- Direct URL access.
- Browser refresh support.
- Browser back and forward support.
- Shareable application URLs.
- Application-specific navigation history.
- Correct synchronization between internal navigation and Next.js routing.

Rules:

- Use supported Next.js navigation APIs.
- Never manually modify internal router state.
- Avoid unnecessary full-page reloads.
- Keep navigation state consistent.
- Disable back and forward controls when corresponding history entries are unavailable.
- Do not create misleading address bars.
- Ensure unknown routes have a meaningful not-found experience.

Test navigation behavior independently of window rendering.

## 8. CONTENT MANAGEMENT RULES

Portfolio content must be separated from application components.

Use structured, strongly typed content files.

Organize content into:

- Profile.
- Biography.
- Experience.
- Projects.
- Skills.
- Education.
- Contact.
- Resume.
- Clippy messages.
- Terminal responses.
- Easter eggs.

Rules:

- Never hardcode portfolio information inside JSX.
- Never duplicate professional information across applications.
- Reuse shared content models.
- Keep content schemas consistent.
- Use stable IDs for content entries.
- Clearly identify placeholder information.
- Never invent professional achievements or credentials.
- Do not publish sensitive contact information without explicit configuration.
- Verify ambiguous information from the supplied resume instead of guessing.

Adding a project should require creating or updating a content entry, not modifying the project rendering engine.

## 9. STYLING AND DESIGN SYSTEM RULES

Use Tailwind CSS consistently.

- Avoid arbitrary inline styles when reusable classes or tokens are appropriate.
- Avoid duplicating large class strings.
- Extract repeated styling into appropriate reusable components or utilities.
- Do not create excessive one-use abstractions.
- Keep design tokens centralized.
- Maintain consistent spacing and typography.
- Maintain a coherent color palette.
- Keep pixel-art rendering sharp.
- Use `image-rendering: pixelated` where appropriate.
- Respect responsive design.
- Respect reduced-motion preferences.

Never use styling hacks to compensate for incorrect component structure.

- Avoid unnecessary `!important`.
- Avoid excessive z-index values without a documented layering strategy.
- Use a centralized z-index scale for desktop layers, windows, menus, dialogs, and notifications.
- Do not mix unrelated styling systems without a clear reason.

## 10. ACCESSIBILITY RULES

Accessibility is mandatory.

Target WCAG 2.2 AA.

Required:

- Semantic HTML.
- Appropriate ARIA roles and properties.
- Accessible names for controls.
- Keyboard navigation.
- Visible focus indicators.
- Correct focus management.
- Screen-reader announcements for important changes.
- Accessible dialogs.
- Accessible menus.
- Accessible forms.
- Appropriate heading hierarchy.
- Sufficient contrast.
- Reduced-motion support.
- Touch-friendly controls.
- Meaningful image descriptions.

Rules:

- Prefer native HTML semantics over custom ARIA implementations.
- Never use ARIA to compensate for fundamentally incorrect HTML.
- Never create keyboard-inaccessible custom controls.
- Never use color alone to communicate information.
- Never remove focus outlines without an accessible replacement.
- Avoid positive `tabindex` values.
- Manage focus when opening and closing application windows.
- Restore focus to the appropriate control when closing dialogs.
- Do not trap focus in non-modal windows.
- Provide accessible alternatives for drag-only interactions.

Every new interactive feature must be evaluated for accessibility before completion.

## 11. SEO RULES

SEO must be implemented alongside application development.

Requirements:

- Unique page titles.
- Unique meta descriptions.
- Canonical URLs.
- Open Graph metadata.
- Social sharing metadata.
- Sitemap.
- Robots configuration.
- Appropriate structured data.
- Semantic HTML.
- Crawlable internal links.
- Server-rendered professional content.

Rules:

- Never depend exclusively on client-side rendering for important portfolio information.
- Never block search engines from public portfolio content accidentally.
- Avoid duplicate metadata.
- Use descriptive URLs.
- Ensure direct application routes are indexable when appropriate.
- Avoid misleading structured data.
- Ensure the resume and professional information have accessible non-desktop entry points.

## 12. PERFORMANCE RULES

Performance is a product requirement.

- Avoid unnecessary JavaScript.
- Avoid unnecessary dependencies.
- Lazy-load heavy applications.
- Optimize images and fonts.
- Avoid layout shifts.
- Avoid expensive rendering loops.
- Avoid unnecessary state subscriptions.
- Avoid memory leaks.
- Clean up event listeners.
- Clean up subscriptions.
- Clean up animation resources.
- Avoid excessive DOM elements.
- Avoid unnecessary global event handlers.
- Optimize canvas rendering.
- Keep animations smooth.
- Respect device capabilities.

Do not optimize prematurely through unreadable code.

Measure before introducing complex optimizations.

## 13. SECURITY AND PRIVACY

- Never commit secrets.
- Never expose private environment variables.
- Never trust user-provided data.
- Validate form submissions.
- Sanitize untrusted content where appropriate.
- Prevent unsafe HTML injection.
- Avoid `dangerouslySetInnerHTML` unless strictly necessary and safely sanitized.
- Use secure server-side handling for external services.
- Protect contact forms against abuse.
- Avoid collecting unnecessary visitor information.
- Never store sensitive personal information in `localStorage`.
- Do not execute arbitrary terminal commands.
- Do not evaluate user-provided JavaScript.
- Do not create arbitrary filesystem access through portfolio applications.

The simulated terminal must remain a safe application-specific command interpreter.

## 14. KEYBOARD SHORTCUT RULES

- Use a centralized shortcut registry.
- Avoid registering duplicate global listeners.
- Avoid interfering with text inputs.
- Respect browser-native shortcuts.
- Clean up event listeners.
- Document every shortcut.
- Support keyboard-only interaction.
- Prevent conflicting shortcuts.
- Keep shortcut behavior consistent.

Do not attach global keyboard handlers independently inside every application.

## 15. CLIPPY AND EASTER EGG RULES

Clippy must remain non-intrusive.

- Use contextual local message selection.
- Keep messages in separate content files.
- Avoid repeated messages unnecessarily.
- Respect dismissal and disable settings.
- Avoid interfering with important interactions.
- Support reduced motion.
- Keep easter egg logic independent from the window manager.

Easter eggs must never make core professional information inaccessible.

Do not introduce hidden behavior that compromises security or privacy.

## 16. TESTING REQUIREMENTS

Testing is part of implementation, not an optional final step.

Use:

- Vitest for unit tests.
- React Testing Library for component behavior.
- Playwright for end-to-end testing.

Prioritize tests for:

- Window state transitions.
- Window focus.
- Navigation history.
- Application registry.
- Persistence.
- Keyboard shortcuts.
- Minesweeper logic.
- Paint functionality.
- Contact form validation.
- Clippy behavior.

Rules:

- Never delete a failing test merely to make the test suite pass.
- Never weaken assertions without justification.
- Never mock the entire application when testing important integration behavior.
- Test important edge cases.
- Test error states.
- Test keyboard accessibility.
- Test mobile behavior.
- Avoid flaky timing-dependent tests.
- Use deterministic test data.

Every bug fix should include a regression test when practical.

## 17. GIT AND FILE MANAGEMENT

- Follow the existing repository conventions.
- Keep changes focused.
- Do not overwrite unrelated user work.
- Do not delete files without understanding their purpose.
- Do not modify generated files manually unless required.
- Do not commit build artifacts.
- Do not commit secrets or local environment files.
- Use descriptive names.
- Keep imports organized.
- Avoid deeply nested directories without a reason.

Never run destructive commands without understanding their consequences.

Do not rewrite the repository just to enforce personal preferences.

## 18. DOCUMENTATION

Keep documentation updated.

Document:

- Project architecture.
- Installation.
- Development commands.
- Environment variables.
- Application registration.
- Window manager behavior.
- Content editing.
- Adding new applications.
- Adding games.
- Adding wallpapers.
- Adding translations.
- Running tests.
- Production builds.

Documentation must reflect actual implementation.

Never document functionality that does not exist.

## 19. REQUIRED DEVELOPMENT WORKFLOW

Before implementing any substantial feature:

1. Inspect the repository.
2. Read this `AGENTS.md`.
3. Read relevant existing code.
4. Identify existing patterns and dependencies.
5. Understand architectural implications.
6. Create an implementation plan.
7. Identify edge cases.
8. Implement incrementally.
9. Add or update tests.
10. Run relevant validation commands.
11. Review the final changes.

For small changes, avoid unnecessary planning overhead.

For architectural changes, explain the proposed approach before making broad modifications.

Never assume the repository is empty.

Never overwrite existing implementations without inspection.

## 20. VALIDATION BEFORE COMPLETION

Before declaring a task complete, run the relevant checks available in the repository.

At minimum, when applicable:

- TypeScript type checking.
- ESLint.
- Unit tests.
- Production build.
- Relevant integration tests.
- Relevant Playwright tests.

Inspect the output.

Do not claim tests passed if they were not executed.

Do not hide build failures.

If an existing unrelated failure prevents validation, report it explicitly.

Fix errors introduced by your changes.

## 21. AGENT BEHAVIOR

When working on this project:

- Be a senior engineer, not merely a code generator.
- Think about maintainability before implementation.
- Challenge unnecessarily complicated solutions.
- Prefer established project patterns.
- Identify architectural problems early.
- Do not blindly follow instructions that introduce security or accessibility problems.
- Explain important trade-offs.
- Ask questions only when a missing decision materially blocks implementation.
- Make reasonable decisions for minor details.
- Do not repeatedly ask for information already present in the repository or documentation.

Never claim that a feature is complete based only on the presence of its UI.

Verify actual behavior.

If a requested feature cannot be implemented correctly, explain why and propose a practical alternative.

## 22. DEFINITION OF DONE

A task is complete only when:

- The requested functionality actually works.
- Existing functionality has not been unnecessarily broken.
- Types are correct.
- No prohibited TypeScript shortcuts were introduced.
- Error states are handled.
- Accessibility has been considered.
- Responsive behavior is correct where applicable.
- Tests have been added or updated where appropriate.
- Relevant checks have been executed.
- Documentation has been updated when necessary.
- No fake or unfinished functionality is presented as complete.

## FINAL PRINCIPLE

Build software that is understandable, predictable, accessible, performant, and maintainable.

The Windows 98-inspired aesthetic is the visual identity.

The underlying implementation must meet modern professional engineering standards.

Never sacrifice engineering quality for visual nostalgia or implementation speed.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
