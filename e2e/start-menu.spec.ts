import { expect, test } from "@playwright/test";
import { appWindow, gotoDesktop } from "./helpers";

const SUBMENUS = ["Programs", "Games", "Accessories", "Settings"] as const;

test.describe("Start menu", () => {
  test("shows every hovered submenu beside the Start menu and inside the viewport", async ({
    page,
  }) => {
    await gotoDesktop(page);
    await page.locator("[data-start-button]").click();

    const menu = page.getByRole("menu", { name: "Start menu" });
    await expect(menu).toBeVisible();
    const menuBox = await menu.boundingBox();
    if (!menuBox) throw new Error("Start menu has no bounding box");
    const taskbarBox = await page.locator(".taskbar").boundingBox();
    if (!taskbarBox) throw new Error("Taskbar has no bounding box");

    for (const submenuName of SUBMENUS) {
      const parentItem = menu.getByRole("menuitem", { name: new RegExp(`^${submenuName}`) });
      await parentItem.hover();
      const submenu = page.getByRole("menu", { name: submenuName });
      await expect(submenu).toBeVisible();

      const parentBox = await parentItem.boundingBox();
      if (!parentBox) throw new Error(`${submenuName} item has no bounding box`);
      const submenuBox = await submenu.boundingBox();
      if (!submenuBox) throw new Error(`${submenuName} submenu has no bounding box`);

      // The submenu opens to the right of the Start menu with its first row
      // level with the hovered parent item.
      expect(submenuBox.x).toBeGreaterThanOrEqual(menuBox.x + menuBox.width + 1);
      expect(submenuBox.x + submenuBox.width).toBeLessThanOrEqual(1280);
      expect(Math.abs(submenuBox.y - parentBox.y)).toBeLessThanOrEqual(2);
      expect(submenuBox.y).toBeGreaterThanOrEqual(0);
      expect(submenuBox.y + submenuBox.height).toBeLessThanOrEqual(taskbarBox.y - 4);
      expect(submenuBox.width).toBeGreaterThanOrEqual(240);

      const background = await submenu.evaluate((element) => getComputedStyle(element).backgroundColor);
      expect(background).not.toBe("rgba(0, 0, 0, 0)");
      expect(background).not.toBe("transparent");

      const items = submenu.getByRole("menuitem");
      await expect(items.first()).toBeVisible();
      for (const item of await items.all()) {
        const itemBox = await item.boundingBox();
        if (!itemBox) throw new Error("Submenu item has no bounding box");
        expect(itemBox.x).toBeGreaterThanOrEqual(submenuBox.x);
        expect(itemBox.x + itemBox.width).toBeLessThanOrEqual(submenuBox.x + submenuBox.width + 1);
      }
    }
  });

  test("supports arrow-key submenu navigation and returns focus on ArrowLeft, Backspace and Escape", async ({
    page,
  }) => {
    await gotoDesktop(page);
    const startButton = page.locator("[data-start-button]");
    await startButton.click();
    const menu = page.getByRole("menu", { name: "Start menu" });
    const programs = menu.getByRole("menuitem", { name: /^Programs/ });
    const games = menu.getByRole("menuitem", { name: /^Games/ });
    const accessories = menu.getByRole("menuitem", { name: /^Accessories/ });
    await expect(programs).toBeFocused();

    await page.keyboard.press("ArrowDown");
    await expect(games).toBeFocused();
    await page.keyboard.press("ArrowRight");
    const gamesMenu = page.getByRole("menu", { name: "Games" });
    await expect(gamesMenu).toBeVisible();
    const minesweeper = gamesMenu.getByRole("menuitem", { name: /^Minesweeper/ });
    const snake = gamesMenu.getByRole("menuitem", { name: /^Snake/ });
    await expect(minesweeper).toBeFocused();

    await page.keyboard.press("ArrowDown");
    await expect(snake).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(gamesMenu).toHaveCount(0);
    await expect(games).toBeFocused();

    await page.keyboard.press("ArrowDown");
    await expect(accessories).toBeFocused();
    await page.keyboard.press("ArrowRight");
    const accessoriesMenu = page.getByRole("menu", { name: "Accessories" });
    await expect(accessoriesMenu.getByRole("menuitem", { name: /^Notepad/ })).toBeFocused();

    await page.keyboard.press("Backspace");
    await expect(accessoriesMenu).toHaveCount(0);
    await expect(accessories).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
    await expect(startButton).toBeFocused();
  });

  test("launches an app from a submenu and closes the menu", async ({ page }) => {
    await gotoDesktop(page);
    await page.locator("[data-start-button]").click();
    const menu = page.getByRole("menu", { name: "Start menu" });
    await menu.getByRole("menuitem", { name: /^Accessories/ }).click();
    const accessories = page.getByRole("menu", { name: "Accessories" });
    await expect(accessories).toBeVisible();
    await accessories.getByRole("menuitem", { name: /^Notepad/ }).click();

    await expect(menu).toHaveCount(0);
    await expect(appWindow(page, "Notepad")).toBeVisible();
    await expect(page).toHaveURL(/\/notepad$/);
  });

  test("closes when clicking outside the menu", async ({ page }) => {
    await gotoDesktop(page);
    await page.locator("[data-start-button]").click();
    const menu = page.getByRole("menu", { name: "Start menu" });
    await expect(menu).toBeVisible();
    await page.mouse.click(1000, 250);
    await expect(menu).toHaveCount(0);
  });
});
