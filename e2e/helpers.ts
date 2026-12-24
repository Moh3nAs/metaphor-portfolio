import { expect, type Locator, type Page } from "@playwright/test";

/**
 * Boot screen helper: on a fresh browser profile the OS shows the boot
 * sequence; clicking "Skip intro" completes it immediately and persists the
 * boot flag. Later visits in the same context land straight on the desktop.
 */
export async function dismissBoot(page: Page): Promise<void> {
  const skip = page.getByRole("button", { name: "Skip intro" });
  const shell = page.locator(".desktop-root, .mobile-os");
  await expect(skip.or(shell).first()).toBeVisible();
  if (await skip.isVisible()) {
    await skip.click();
  }
  await expect(shell.first()).toBeVisible();
}

/** Navigates to a portfolio URL and waits for the interactive OS to boot. */
export async function gotoDesktop(page: Page, path = "/"): Promise<void> {
  await page.goto(path);
  await dismissBoot(page);
}

/** Returns the application window (role dialog) whose titlebar shows `name`. */
export function appWindow(page: Page, name: string): Locator {
  return page.getByRole("dialog", { name, exact: true });
}

/** Waits for opening/dialog animations on an element to finish before measuring it. */
export async function waitForAnimations(locator: Locator): Promise<void> {
  await locator.evaluate(async (element) => {
    await Promise.all(
      element.getAnimations().map((animation) => animation.finished.catch(() => undefined)),
    );
  });
}

/** Opens an application by double-clicking its desktop icon. */
export async function openDesktopIcon(page: Page, label: string): Promise<void> {
  await page.locator(`.desktop-icon[aria-label="${label}"]`).dblclick();
}

/** Opens an application from the Start menu through its submenu. */
export async function openFromStartMenu(
  page: Page,
  submenu: "Programs" | "Games" | "Accessories" | "Settings",
  appName: string,
): Promise<void> {
  const start = page.locator("[data-start-button]");
  await start.click();
  const menu = page.getByRole("menu", { name: "Start menu" });
  await expect(menu).toBeVisible();
  await menu.getByRole("menuitem", { name: new RegExp(`^${submenu}`) }).click();
  const sub = page.getByRole("menu", { name: submenu });
  await expect(sub).toBeVisible();
  await sub.getByRole("menuitem", { name: new RegExp(`^${appName}`) }).click();
  await expect(menu).toBeHidden();
}

/** Asserts the document itself never scrolls (only OS panes may scroll). */
export async function expectNoPageScroll(page: Page): Promise<void> {
  const metrics = await page.evaluate(() => {
    const root = document.documentElement;
    const body = document.body;
    return {
      rootOverflow: getComputedStyle(root).overflow,
      bodyOverflow: getComputedStyle(body).overflow,
      scrollY: window.scrollY,
      scrollX: window.scrollX,
      rootScrollHeight: root.scrollHeight,
      rootClientHeight: root.clientHeight,
      rootScrollWidth: root.scrollWidth,
      rootClientWidth: root.clientWidth,
    };
  });
  expect(metrics.rootOverflow).toBe("hidden");
  expect(metrics.scrollY).toBe(0);
  expect(metrics.scrollX).toBe(0);
  expect(metrics.rootScrollHeight).toBeLessThanOrEqual(metrics.rootClientHeight);
  expect(metrics.rootScrollWidth).toBeLessThanOrEqual(metrics.rootClientWidth);
}
