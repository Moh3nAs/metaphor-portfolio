import { expect, test } from "@playwright/test";
import { dismissBoot, expectNoPageScroll } from "./helpers";

test.describe("mobile OS shell", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("renders the touch home screen without the desktop shell or page scrolling", async ({
    page,
  }) => {
    await page.goto("/");
    await dismissBoot(page);

    await expect(page.locator(".mobile-os")).toBeVisible();
    await expect(page.locator(".desktop-root")).toHaveCount(0);
    await expect(page.locator(".taskbar")).toHaveCount(0);
    await expectNoPageScroll(page);

    await expect(page.getByRole("heading", { level: 1, name: "Mohsen Aslani" })).toBeVisible();
    const apps = page.getByRole("navigation", { name: "Applications" });
    await expect(apps).toBeVisible();
    await expect(apps.getByRole("button", { name: /Projects/ })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Dock" })).toBeVisible();
    await expect(page.locator(".mobile-widget .mobile-app-icon")).toHaveCount(12);

    // The home scroll area (and its scrollbar) ends above the Clippy/dock band.
    const homeBox = await page.locator(".mobile-home").boundingBox();
    const clippyBox = await page.locator(".mobile-clippy__button").boundingBox();
    if (!homeBox) throw new Error("Mobile home has no bounding box");
    if (!clippyBox) throw new Error("Mobile Clippy has no bounding box");
    expect(homeBox.y + homeBox.height).toBeLessThanOrEqual(clippyBox.y);

    // Mobile visitors are told the full desktop is the best experience, and
    // dismissing the tip is remembered across reloads.
    const tip = page.getByRole("complementary", { name: "Desktop experience tip" });
    await expect(tip).toBeVisible();
    await expect(tip).toContainText("Best experienced on desktop");
    await page.getByRole("button", { name: "Dismiss desktop tip" }).click();
    await expect(tip).toHaveCount(0);
    await page.reload();
    await dismissBoot(page);
    await expect(page.locator(".mobile-os")).toBeVisible();
    await expect(tip).toHaveCount(0);
    await expectNoPageScroll(page);
  });

  test("navigates between home, apps, project sub-routes and the all-apps launcher", async ({
    page,
  }) => {
    await page.goto("/");
    await dismissBoot(page);

    await page
      .getByRole("navigation", { name: "Applications" })
      .getByRole("button", { name: /Projects/ })
      .click();

    // The desktop tip stays visible here too; app controls must remain clickable
    // above the dock and Clippy mascot.
    await expect(page.getByRole("complementary", { name: "Desktop experience tip" })).toBeVisible();
    await expect(page).toHaveURL(/\/projects$/);
    const projectsView = page.getByRole("region", { name: "Projects application" });
    await expect(projectsView).toBeVisible();
    await expect(projectsView.locator(".mobile-app-view__content")).toBeVisible();

    const listbox = projectsView.getByRole("listbox", { name: "Project case studies" });
    await expect(listbox).toBeVisible();
    await listbox.getByRole("option", { name: /Organizational Automation Platform/ }).click();
    await projectsView.getByRole("button", { name: "Open", exact: true }).click();
    await expect(page).toHaveURL(/\/projects\/organizational-automation-platform$/);
    await expect(projectsView.getByRole("heading", { level: 1 })).toContainText(
      "Organizational Automation Platform",
    );
    const scroller = projectsView.locator(".mobile-app-view__content");
    await expect(scroller).toBeVisible();
    const scrollerBox = await scroller.boundingBox();
    const clippyBox = await page.locator(".mobile-clippy__button").boundingBox();
    if (!scrollerBox) throw new Error("Mobile app scroller has no bounding box");
    if (!clippyBox) throw new Error("Mobile Clippy has no bounding box");
    expect(scrollerBox.y + scrollerBox.height).toBeLessThanOrEqual(clippyBox.y);
    await expect(projectsView.locator(".app-scroll")).toBeVisible();
    await expectNoPageScroll(page);

    await projectsView.getByRole("button", { name: "Back to Projects" }).click();
    await expect(page).toHaveURL(/\/projects$/);

    await projectsView.getByRole("button", { name: "Open all apps" }).click();
    const launcher = page.getByRole("dialog", { name: "All applications" });
    await expect(launcher).toBeVisible();
    await expect(launcher.getByRole("listitem")).toHaveCount(14);
    await launcher.getByRole("button", { name: /Control Panel/ }).click();
    await expect(launcher).toBeHidden();
    await expect(page).toHaveURL(/\/control-panel$/);
    await expect(page.getByRole("region", { name: "Control Panel application" })).toBeVisible();

    await page.getByRole("button", { name: "Go to home screen" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator(".mobile-home")).toBeVisible();
    await expectNoPageScroll(page);
  });

  test("deep links open full-screen with internal scrolling that survives a refresh", async ({
    page,
  }) => {
    await page.goto("/resume");
    await dismissBoot(page);

    const resumeView = page.getByRole("region", { name: "Resume application" });
    await expect(resumeView).toBeVisible();
    await expectNoPageScroll(page);

    const scroller = resumeView.locator(".app-scroll");
    const metrics = await scroller.evaluate((element) => ({
      scrollHeight: element.scrollHeight,
      clientHeight: element.clientHeight,
      scrollTop: element.scrollTop,
    }));
    expect(metrics.scrollHeight).toBeGreaterThan(metrics.clientHeight);

    const box = await scroller.boundingBox();
    if (!box) throw new Error("Mobile resume scroller has no bounding box");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, 450);
    await expect.poll(() => scroller.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);

    await page.reload();
    await expect(page.getByRole("region", { name: "Resume application" })).toBeVisible();
    await expect(page.locator(".mobile-os")).toBeVisible();
    await expectNoPageScroll(page);
  });

  test("touch controls: swiping steers Snake and touch targets are finger-sized", async ({
    page,
  }) => {
    await page.goto("/games/snake");
    await dismissBoot(page);

    const snakeView = page.getByRole("region", { name: "Snake application" });
    await expect(snakeView).toBeVisible();
    const board = snakeView.locator("canvas[role='img']");
    await expect(board).toHaveAttribute("aria-label", /Ready to play/);

    const box = await board.boundingBox();
    if (!box) throw new Error("Snake board has no bounding box");
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const gesture = {
      pointerId: 7,
      pointerType: "touch",
      isPrimary: true,
      button: 0,
      bubbles: true,
    };
    await board.dispatchEvent("pointerdown", { ...gesture, clientX: x, clientY: y });
    await board.dispatchEvent("pointermove", { ...gesture, clientX: x, clientY: y - 60 });
    await board.dispatchEvent("pointerup", { ...gesture, clientX: x, clientY: y - 60 });

    await expect(board).toHaveAttribute("aria-label", /Playing/);
    await expect(board).toHaveAttribute("aria-label", /Direction: up/);

    const headerButtons = snakeView.locator(".mobile-app-view__icon-btn");
    const headerCount = await headerButtons.count();
    expect(headerCount).toBeGreaterThan(0);
    for (let index = 0; index < headerCount; index += 1) {
      const buttonBox = await headerButtons.nth(index).boundingBox();
      if (!buttonBox) throw new Error(`Mobile header button ${index} has no bounding box`);
      expect(buttonBox.width).toBeGreaterThanOrEqual(44);
      expect(buttonBox.height).toBeGreaterThanOrEqual(44);
    }

    await page.goto("/games/minesweeper");
    const minesweeperView = page.getByRole("region", { name: "Minesweeper application" });
    await expect(minesweeperView).toBeVisible();
    const firstCell = minesweeperView.locator(".minesweeper-cell").first();
    await expect
      .poll(async () => {
        const cellBox = await firstCell.boundingBox();
        return cellBox?.width ?? 0;
      })
      .toBeGreaterThanOrEqual(36);
    await expectNoPageScroll(page);
  });
});
