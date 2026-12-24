import { expect, test } from "@playwright/test";
import { appWindow, dismissBoot, gotoDesktop } from "./helpers";

test.describe("routing, window history and unknown routes", () => {
  test("direct URLs open the matching application window", async ({ page }) => {
    test.setTimeout(120_000);
    const routes: Array<[string, string]> = [
      ["/about", "About Me"],
      ["/experience", "Experience"],
      ["/projects", "Projects"],
      ["/skills", "Skills"],
      ["/resume", "Resume"],
      ["/contact", "Contact"],
      ["/control-panel", "Control Panel"],
      ["/notepad", "Notepad"],
      ["/terminal", "Terminal"],
      ["/paint", "Paint"],
      ["/help", "Help"],
      ["/my-computer", "My Computer"],
      ["/recycle-bin", "Recycle Bin"],
      ["/games/minesweeper", "Minesweeper"],
      ["/games/snake", "Snake"],
    ];

    await gotoDesktop(page);
    for (const [route, appName] of routes) {
      await page.goto(route);
      await dismissBoot(page);
      await expect(appWindow(page, appName), `${route} should open ${appName}`).toBeVisible();
      await expect(page).toHaveURL(new RegExp(`${route.replace(/\//g, "\\/")}$`));
    }

    // A project case-study URL opens Projects directly on that record.
    await page.goto("/projects/industrial-construction-platform");
    await dismissBoot(page);
    const projects = appWindow(page, "Projects");
    await expect(projects).toBeVisible();
    await expect(projects.getByRole("heading", { level: 1 })).toContainText(
      "Industrial Construction Platform",
    );
    await expect(page).toHaveURL(/\/projects\/industrial-construction-platform$/);
  });

  test("window back/forward controls and browser history stay in sync", async ({ page }) => {
    await gotoDesktop(page, "/projects");
    const projects = appWindow(page, "Projects");
    await expect(projects).toBeVisible();

    const back = projects.getByRole("button", { name: "Back in Projects" });
    const forward = projects.getByRole("button", { name: "Forward in Projects" });
    await expect(back).toBeDisabled();
    await expect(forward).toBeDisabled();

    await projects
      .getByRole("option", { name: /Organizational Automation Platform/ })
      .dblclick();
    await expect(page).toHaveURL(/\/projects\/organizational-automation-platform$/);
    await expect(projects.getByRole("heading", { level: 1 })).toContainText(
      "Organizational Automation Platform",
    );
    await expect(back).toBeEnabled();
    await expect(forward).toBeDisabled();

    await back.click();
    await expect(page).toHaveURL(/\/projects$/);
    await expect(projects.getByRole("listbox", { name: "Project case studies" })).toBeVisible();
    await expect(back).toBeDisabled();
    await expect(forward).toBeEnabled();

    await forward.click();
    await expect(page).toHaveURL(/\/projects\/organizational-automation-platform$/);
    await expect(projects.getByRole("heading", { level: 1 })).toContainText(
      "Organizational Automation Platform",
    );

    await page.goBack();
    await expect(page).toHaveURL(/\/projects$/);
    await expect(projects.getByRole("listbox", { name: "Project case studies" })).toBeVisible();
    await expect(forward).toBeEnabled();

    await page.goForward();
    await expect(page).toHaveURL(/\/projects\/organizational-automation-platform$/);
    await expect(projects.getByRole("heading", { level: 1 })).toContainText(
      "Organizational Automation Platform",
    );
  });

  test("an unknown address shows a real not-found status and a way back to the desktop", async ({
    page,
  }) => {
    const response = await page.goto("/this-app-does-not-exist");
    expect(response?.status()).toBe(404);
    await dismissBoot(page);

    const dialog = page.getByRole("dialog", { name: "Mohsen OS 98" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Windows cannot find");
    await expect(dialog).toContainText("/this-app-does-not-exist");

    await dialog.getByRole("button", { name: "Go to desktop" }).click();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator(".os-window")).toHaveCount(0);
  });
});
