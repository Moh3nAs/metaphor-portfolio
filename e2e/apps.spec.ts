import { statSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { appWindow, expectNoPageScroll, gotoDesktop, openDesktopIcon } from "./helpers";

test.describe("portfolio applications", () => {
  test("Notepad saves a named note to the desktop and reopens it from its icon", async ({
    page,
  }) => {
    await gotoDesktop(page, "/notepad");
    const notepad = appWindow(page, "Notepad");
    await expect(notepad).toBeVisible();

    const editor = notepad.getByLabel("Note text");
    const note = "Interview notes\nFollow up about the front-end role.";
    await editor.fill(note);
    await expect(notepad.getByRole("status")).toHaveText("Unsaved changes");

    await notepad.getByRole("button", { name: "Save", exact: true }).click();
    const nameDialog = page.getByRole("dialog", { name: "Save note on desktop" });
    await expect(nameDialog).toBeVisible();
    const nameInput = nameDialog.getByLabel("Note name");
    await expect(nameInput).toHaveValue("Note 1");
    await nameInput.fill("Interview prep");
    await nameDialog.getByRole("button", { name: "Save to desktop" }).click();
    await expect(nameDialog).toHaveCount(0);

    await expect(notepad.getByRole("status")).toHaveText(/^Saved \d{2}:\d{2}:\d{2}$/);
    await expect(page).toHaveURL(/\/notepad\?note=/);
    const noteIcon = page.locator('.desktop-icon[aria-label="Interview prep"]');
    await expect(noteIcon).toBeVisible();

    // The saved note survives a reload and keeps its desktop icon.
    await page.reload();
    const reopened = appWindow(page, "Notepad");
    await expect(reopened).toBeVisible();
    await expect(reopened.getByLabel("Note text")).toHaveValue(note);
    await expect(reopened.getByRole("status")).toHaveText(/^Saved \d{2}:\d{2}:\d{2}$/);
    await expect(page).toHaveURL(/\/notepad\?note=/);

    // Closing the window and double-clicking the desktop icon restores the note.
    await reopened.getByRole("button", { name: "Close Notepad" }).click();
    await expect(reopened).toHaveCount(0);
    await noteIcon.dblclick();
    const fromIcon = appWindow(page, "Notepad");
    await expect(fromIcon).toBeVisible();
    await expect(fromIcon.getByLabel("Note text")).toHaveValue(note);
    await expect(page).toHaveURL(/\/notepad\?note=/);
  });

  test("Notepad keeps three notes, warns with Clippy when full and deletes from the desktop", async ({
    page,
  }) => {
    await gotoDesktop(page, "/notepad");
    const notepad = appWindow(page, "Notepad");
    await expect(notepad).toBeVisible();
    const editor = notepad.getByLabel("Note text");

    for (const name of ["Alpha", "Beta", "Gamma"]) {
      await editor.fill(`${name} note text`);
      await notepad.getByRole("button", { name: "Save", exact: true }).click();
      const dialog = page.getByRole("dialog", { name: "Save note on desktop" });
      await expect(dialog).toBeVisible();
      await dialog.getByLabel("Note name").fill(name);
      await dialog.getByRole("button", { name: "Save to desktop" }).click();
      await expect(dialog).toHaveCount(0);
      await expect(notepad.getByRole("status")).toHaveText(/^Saved \d{2}:\d{2}:\d{2}$/);
      if (name !== "Gamma") {
        await notepad.getByRole("button", { name: "New note", exact: true }).click();
        await expect(editor).toHaveValue("");
      }
    }

    await expect(notepad.getByText("3/3 saved")).toBeVisible();
    for (const name of ["Alpha", "Beta", "Gamma"]) {
      await expect(page.locator(`.desktop-icon[aria-label="${name}"]`)).toBeVisible();
    }

    // Starting another blank draft at capacity triggers the Clippy storage reminder.
    await notepad.getByRole("button", { name: "New note", exact: true }).click();
    await expect(editor).toHaveValue("");
    await expect(page.locator(".clippy__bubble")).toContainText(
      "Remember, you can only keep 3 notes on the desktop. Storage is full, so this new note won't be saved until you delete one.",
    );

    // Deletion is available from the desktop icon's context menu with confirmation.
    await notepad.getByRole("button", { name: "Close Notepad" }).click();
    await expect(notepad).toHaveCount(0);
    const gammaIcon = page.locator('.desktop-icon[aria-label="Gamma"]');
    await gammaIcon.click({ button: "right" });
    await page.getByRole("menuitem", { name: "Delete note" }).click();
    const deleteDialog = page.getByRole("dialog", { name: "Delete note" });
    await expect(deleteDialog).toBeVisible();
    await deleteDialog.getByRole("button", { name: "Delete note" }).click();
    await expect(gammaIcon).toHaveCount(0);
    await expect(page.locator('.desktop-icon[aria-label="Alpha"]')).toHaveCount(1);
    await expect(page.locator('.desktop-icon[aria-label="Beta"]')).toHaveCount(1);

    await openDesktopIcon(page, "Notepad");
    const reopened = appWindow(page, "Notepad");
    await expect(reopened).toBeVisible();
    await expect(reopened.getByText("Desktop notes (2/3):")).toBeVisible();
    await expect(reopened.getByRole("status")).toHaveText("New note — not saved yet");
  });

  test("About Me shows the pixel-art portrait with real alt text", async ({ page }) => {
    await gotoDesktop(page, "/about");
    const about = appWindow(page, "About Me");
    await expect(about).toBeVisible();

    const portrait = about.getByRole("img", {
      name: "Pixel-art portrait of me wearing glasses and a grey hoodie",
    });
    await expect(portrait).toBeVisible();
    await expect(portrait).toHaveAttribute("src", "/images/about-portrait.webp");
    await expect
      .poll(() =>
        portrait.evaluate(
          (image) => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0,
        ),
      )
      .toBe(true);
  });

  test("Terminal runs real commands, opens apps and refuses to open hidden ones", async ({
    page,
  }) => {
    await gotoDesktop(page, "/terminal");
    const terminal = appWindow(page, "Terminal");
    await expect(terminal).toBeVisible();
    const output = terminal.getByRole("log", { name: "Terminal output" });
    const input = terminal.getByLabel("Terminal command");

    await input.fill("help");
    await input.press("Enter");
    await expect(output).toContainText("Show this help");
    await expect(output).toContainText("open <app> [path]");

    await input.fill("open secret");
    await input.press("Enter");
    await expect(output).toContainText("'secret' is not listed on this computer");
    await expect(appWindow(page, "Secret")).toHaveCount(0);

    await input.fill("open about");
    await input.press("Enter");
    await expect(output).toContainText("Opening About Me");
    const about = appWindow(page, "About Me");
    await expect(about).toBeVisible();
    await expect(page).toHaveURL(/\/about$/);
    // Both windows stay open; the newly opened app is the active one.
    await expect(page.locator(".os-window")).toHaveCount(2);
    await expect(about).toHaveAttribute("data-active", "true");
    await expect(terminal).toHaveAttribute("data-active", "false");
    await expectNoPageScroll(page);
  });

  test("the Konami code unlocks the Secret desktop icon and opens the secret room", async ({
    page,
  }) => {
    await gotoDesktop(page);
    await expect(page.locator(".desktop-icon")).toHaveCount(11);
    await expect(page.locator('.desktop-icon[aria-label="Secret"]')).toHaveCount(0);

    for (const key of [
      "ArrowUp",
      "ArrowUp",
      "ArrowDown",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "ArrowLeft",
      "ArrowRight",
      "b",
      "a",
    ]) {
      await page.keyboard.press(key);
    }

    await expect(page.locator(".notification-stack")).toContainText("Secret unlocked: Retro Code");
    await expect(page.locator(".desktop-icon")).toHaveCount(12);
    await expect(page.locator('.desktop-icon[aria-label="Secret"]')).toBeVisible();

    await openDesktopIcon(page, "Secret");
    const secret = appWindow(page, "Secret");
    await expect(secret).toBeVisible();
    await expect(page).toHaveURL(/\/secret$/);
    await expect(secret.getByRole("heading", { level: 1 })).toContainText(
      "Welcome, curious visitor",
    );

    // Unlock progress survives a reload.
    await page.reload();
    await expect(appWindow(page, "Secret")).toBeVisible();
    await expect(page.locator(".desktop-icon")).toHaveCount(12);
  });

  test("Minesweeper uses pixel-art mine, flag and face sprites instead of modern icons", async ({
    page,
  }) => {
    await gotoDesktop(page, "/games/minesweeper");
    const game = appWindow(page, "Minesweeper");
    await expect(game).toBeVisible();

    const grid = game.getByRole("grid", { name: /Beginner Minesweeper board/ });
    const cells = grid.getByRole("gridcell");
    await expect(cells).toHaveCount(81);
    await expect(grid.locator("svg.lucide")).toHaveCount(0);

    const faceButton = game.getByRole("button", { name: "New game" });
    const playingFace = await faceButton.locator("svg").innerHTML();
    await expect(faceButton.locator('svg[shape-rendering="crispEdges"]')).toHaveCount(1);
    await expect(game.getByRole("group", { name: "Difficulty" }).locator("svg.lucide")).toHaveCount(
      0,
    );

    // Right-clicking plants a retro pixel flag and updates the mine counter.
    const firstCell = cells.first();
    await firstCell.click({ button: "right" });
    await expect(firstCell).toHaveAttribute("data-flagged", "true");
    await expect(firstCell.locator('svg[shape-rendering="crispEdges"]')).toHaveCount(1);
    await expect(game.getByLabel("Mines remaining: 9")).toBeVisible();
    await firstCell.click({ button: "right" });
    await expect(firstCell).toHaveAttribute("data-flagged", "false");
    await expect(game.getByLabel("Mines remaining: 10")).toBeVisible();

    // Reveal cells until a mine is hit; revealed mines must be pixel sprites too.
    for (let index = 0; index < 81; index += 1) {
      if ((await game.locator(".minesweeper-cell[data-exploded='true']").count()) > 0) break;
      await cells.nth(index).click();
    }
    await expect(game.locator(".minesweeper-cell[data-exploded='true']")).toHaveCount(1);
    await expect(game.getByRole("status")).toContainText("Boom!");
    const revealedSprites = game.locator(
      '.minesweeper-cell[data-revealed="true"] svg[shape-rendering="crispEdges"]',
    );
    await expect(revealedSprites).toHaveCount(10);
    await expect(grid.locator("svg.lucide")).toHaveCount(0);
    expect(await faceButton.locator("svg").innerHTML()).not.toBe(playingFace);

    await faceButton.click();
    await expect(game.locator(".minesweeper-cell[data-exploded='true']")).toHaveCount(0);
    await expect(game.getByLabel("Mines remaining: 10")).toBeVisible();
    await expectNoPageScroll(page);
  });

  test("Paint draws on its pixel canvas and exports a scaled PNG file", async ({ page }) => {
    await gotoDesktop(page, "/paint");
    const paint = appWindow(page, "Paint");
    await expect(paint).toBeVisible();

    const canvas = paint.locator("canvas");
    await canvas.scrollIntoViewIfNeeded();
    const box = await canvas.boundingBox();
    if (!box) throw new Error("Paint canvas has no bounding box");
    const centerX = box.x + box.width / 2;
    const centerY = box.y + box.height / 2;
    await page.mouse.move(centerX - 40, centerY - 25);
    await page.mouse.down();
    await page.mouse.move(centerX + 45, centerY + 30, { steps: 8 });
    await page.mouse.up();

    const [download] = await Promise.all([
      page.waitForEvent("download"),
      paint.getByRole("button", { name: "Export PNG" }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^mohsen-paint-\d{8}-\d{6}\.png$/);
    const filePath = await download.path();
    if (!filePath) throw new Error("Paint export did not produce a downloaded file");
    expect(statSync(filePath).size).toBeGreaterThan(100);
    await expect(paint.getByRole("status")).toContainText("Exported 640 × 480 PNG");
    await expectNoPageScroll(page);
  });
});
