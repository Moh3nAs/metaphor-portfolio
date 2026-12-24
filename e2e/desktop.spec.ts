import { expect, test } from "@playwright/test";
import {
  appWindow,
  expectNoPageScroll,
  gotoDesktop,
  openDesktopIcon,
  openFromStartMenu,
  waitForAnimations,
} from "./helpers";

test.describe("desktop shell and windows", () => {
  test("boots to a desktop with no document scrollbars and skips the boot on reload", async ({
    page,
  }) => {
    await page.goto("/");
    const skip = page.getByRole("button", { name: "Skip intro" });
    await expect(skip).toBeVisible();
    await expect(page.locator(".boot-screen")).toBeVisible();
    await skip.click();

    await expect(page.locator(".desktop-root")).toBeVisible();
    await expect(page.locator(".taskbar")).toBeVisible();
    // 11 default icons: the Secret icon stays hidden until its easter egg is unlocked.
    await expect(page.locator(".desktop-icon")).toHaveCount(11);
    await expect(page.locator('.desktop-icon[aria-label="Secret"]')).toHaveCount(0);
    await expectNoPageScroll(page);

    await page.reload();
    await expect(page.locator(".desktop-root")).toBeVisible();
    await expect(page.locator(".boot-screen")).toHaveCount(0);
    await expectNoPageScroll(page);
  });

  test("opens an app from its desktop icon, updates the URL and syncs the taskbar", async ({
    page,
  }) => {
    await gotoDesktop(page);
    await openDesktopIcon(page, "About Me");

    const about = appWindow(page, "About Me");
    await expect(about).toBeVisible();
    await expect(about).toHaveAttribute("data-active", "true");
    await expect(page).toHaveURL(/\/about$/);
    const taskbarButton = page.locator(".taskbar-button", { hasText: "About Me" });
    await expect(taskbarButton).toHaveAttribute("data-active", "true");
    await expect(taskbarButton).toHaveAttribute("aria-pressed", "true");

    // The server-rendered fallback is hidden while the OS is active.
    await expect(page.locator("#seo-fallback")).toBeHidden();
    await expectNoPageScroll(page);
  });

  test("focuses, minimizes, restores and closes overlapping windows", async ({ page }) => {
    await gotoDesktop(page);
    await openDesktopIcon(page, "About Me");
    await openDesktopIcon(page, "Notepad");

    const about = appWindow(page, "About Me");
    const notepad = appWindow(page, "Notepad");
    await expect(notepad).toHaveAttribute("data-active", "true");
    await expect(page).toHaveURL(/\/notepad$/);

    // Clicking the inactive window's titlebar focuses it and updates the URL.
    await about.locator(".window-titlebar").click({ position: { x: 80, y: 10 } });
    await expect(about).toHaveAttribute("data-active", "true");
    await expect(notepad).toHaveAttribute("data-active", "false");
    await expect(page).toHaveURL(/\/about$/);

    await about.getByRole("button", { name: "Minimize About Me" }).click();
    await expect(about).toBeHidden();
    await expect(notepad).toHaveAttribute("data-active", "true");
    await expect(page).toHaveURL(/\/notepad$/);
    const minimizedTaskbar = page.locator(".taskbar-button", { hasText: "About Me" });
    await expect(minimizedTaskbar).toHaveAttribute("data-minimized", "true");

    await minimizedTaskbar.click();
    await expect(about).toBeVisible();
    await expect(about).toHaveAttribute("data-active", "true");
    await expect(page).toHaveURL(/\/about$/);

    await about.getByRole("button", { name: "Close About Me" }).click();
    await expect(about).toHaveCount(0);
    await expect(notepad).toHaveAttribute("data-active", "true");
    await expect(page).toHaveURL(/\/notepad$/);

    await notepad.getByRole("button", { name: "Close Notepad" }).click();
    await expect(notepad).toHaveCount(0);
    await expect(page.locator(".os-window")).toHaveCount(0);
    await expect(page).toHaveURL(/\/$/);
  });

  test("drags a window by its titlebar and resizes it from the corner", async ({ page }) => {
    await gotoDesktop(page);
    await openDesktopIcon(page, "About Me");
    const about = appWindow(page, "About Me");
    await expect(about).toBeVisible();
    await waitForAnimations(about);

    const initial = await about.boundingBox();
    if (!initial) throw new Error("About window has no bounding box");

    const titlebar = await about.locator(".window-titlebar").boundingBox();
    if (!titlebar) throw new Error("Titlebar has no bounding box");
    const grabX = titlebar.x + Math.min(140, titlebar.width / 2);
    const grabY = titlebar.y + titlebar.height / 2;
    await page.mouse.move(grabX, grabY);
    await page.mouse.down();
    await page.mouse.move(grabX + 70, grabY + 45, { steps: 6 });
    await page.mouse.up();

    const moved = await about.boundingBox();
    if (!moved) throw new Error("Moved window has no bounding box");
    expect(Math.abs(moved.x - (initial.x + 70))).toBeLessThanOrEqual(2);
    expect(Math.abs(moved.y - (initial.y + 45))).toBeLessThanOrEqual(2);

    const handle = await about.locator(".resize-handle--se").boundingBox();
    if (!handle) throw new Error("Resize handle has no bounding box");
    const handleX = handle.x + handle.width / 2;
    const handleY = handle.y + handle.height / 2;
    await page.mouse.move(handleX, handleY);
    await page.mouse.down();
    await page.mouse.move(handleX + 55, handleY + 35, { steps: 6 });
    await page.mouse.up();

    const resized = await about.boundingBox();
    if (!resized) throw new Error("Resized window has no bounding box");
    expect(Math.abs(resized.width - (moved.width + 55))).toBeLessThanOrEqual(3);
    expect(Math.abs(resized.height - (moved.height + 35))).toBeLessThanOrEqual(3);
    await expectNoPageScroll(page);
  });

  test("maximizes and restores a window to its previous bounds", async ({ page }) => {
    await gotoDesktop(page);
    await openDesktopIcon(page, "About Me");
    const about = appWindow(page, "About Me");
    await waitForAnimations(about);
    const before = await about.boundingBox();
    if (!before) throw new Error("About window has no bounding box");

    await about.getByRole("button", { name: "Maximize About Me" }).click();
    await expect(about).toHaveAttribute("data-maximized", "true");
    const maximized = await about.boundingBox();
    if (!maximized) throw new Error("Maximized window has no bounding box");
    expect(maximized.x).toBeLessThanOrEqual(1);
    expect(maximized.y).toBeLessThanOrEqual(1);
    expect(maximized.width).toBeGreaterThanOrEqual(1278);
    expect(maximized.height).toBeGreaterThanOrEqual(740);

    await about.getByRole("button", { name: "Restore About Me" }).click();
    await expect(about).toHaveAttribute("data-maximized", "false");
    const restored = await about.boundingBox();
    if (!restored) throw new Error("Restored window has no bounding box");
    expect(Math.abs(restored.x - before.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(restored.y - before.y)).toBeLessThanOrEqual(1);
    expect(Math.abs(restored.width - before.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(restored.height - before.height)).toBeLessThanOrEqual(1);
    await expectNoPageScroll(page);
  });

  test("scrolls long app content inside the window while the page stays fixed", async ({
    page,
  }) => {
    await gotoDesktop(page, "/resume");
    const resume = appWindow(page, "Resume");
    await expect(resume).toBeVisible();

    const scroller = resume.locator(".app-scroll");
    await expect(scroller).toBeVisible();
    const metrics = await scroller.evaluate((element) => ({
      overflowY: getComputedStyle(element).overflowY,
      scrollHeight: element.scrollHeight,
      clientHeight: element.clientHeight,
      scrollTop: element.scrollTop,
    }));
    expect(metrics.overflowY).toBe("auto");
    expect(metrics.scrollHeight).toBeGreaterThan(metrics.clientHeight);
    expect(metrics.scrollTop).toBe(0);

    const box = await scroller.boundingBox();
    if (!box) throw new Error("Resume scroller has no bounding box");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, 500);
    await expect
      .poll(() => scroller.evaluate((element) => element.scrollTop))
      .toBeGreaterThan(0);

    const pageScroll = await page.evaluate(() => ({
      scrollY: window.scrollY,
      root: document.documentElement.scrollHeight,
      viewport: window.innerHeight,
    }));
    expect(pageScroll.scrollY).toBe(0);
    expect(pageScroll.root).toBeLessThanOrEqual(pageScroll.viewport);
    await expectNoPageScroll(page);
  });

  test("offers to close a window when the configured limit is reached", async ({ page }) => {
    await gotoDesktop(page);
    const initialApps: Array<[Parameters<typeof openFromStartMenu>[1], string]> = [
      ["Programs", "Projects"],
      ["Programs", "Experience"],
      ["Programs", "Skills"],
      ["Programs", "Resume"],
      ["Programs", "About Me"],
      ["Programs", "Contact"],
      ["Programs", "My Computer"],
      ["Games", "Minesweeper"],
    ];
    for (const [submenu, appName] of initialApps) {
      await openFromStartMenu(page, submenu, appName);
    }
    await expect(page.locator(".os-window")).toHaveCount(8);

    await openFromStartMenu(page, "Games", "Snake");
    const limitDialog = page.getByRole("dialog", { name: "Window limit reached" });
    await expect(limitDialog).toBeVisible();
    await expect(limitDialog).toContainText("configured limit is 8");
    await expect(limitDialog).toContainText("Snake");
    await expect(page.locator(".os-window")).toHaveCount(8);

    await limitDialog.getByRole("button", { name: "Close Resume and open Snake" }).click();
    await expect(limitDialog).toBeHidden();
    await expect(appWindow(page, "Snake")).toBeVisible();
    await expect(appWindow(page, "Resume")).toHaveCount(0);
    await expect(page.locator(".os-window")).toHaveCount(8);
    await expect(page).toHaveURL(/\/games\/snake$/);
  });
});
