import { expect, test, type Page } from "@playwright/test";
import { DESKTOP_GRID, type GridCell, type IconPoint } from "../src/config/desktop-icons";
import { appWindow, gotoDesktop, openDesktopIcon } from "./helpers";

/** Jitter inside a cell, used to prove drops snap instead of landing on raw pixels. */
const DROP_JITTER = { x: 28, y: 20 } as const;

function gridPosition(cell: GridCell): IconPoint {
  return {
    x: DESKTOP_GRID.startX + cell.column * DESKTOP_GRID.columnGap,
    y: DESKTOP_GRID.startY + cell.row * DESKTOP_GRID.rowGap,
  };
}

async function getIconBox(page: Page, label: string) {
  const icon = page.locator(`.desktop-icon[aria-label="${label}"]`);
  const layer = page.locator(".desktop-icons-layer");
  const [iconBox, layerBox] = await Promise.all([icon.boundingBox(), layer.boundingBox()]);
  if (!iconBox || !layerBox) {
    throw new Error(`Missing bounding box for the "${label}" icon or the desktop icon layer.`);
  }
  return { iconBox, layerBox };
}

async function iconPosition(page: Page, label: string): Promise<IconPoint> {
  const { iconBox, layerBox } = await getIconBox(page, label);
  return {
    x: Math.round(iconBox.x - layerBox.x),
    y: Math.round(iconBox.y - layerBox.y),
  };
}

async function iconCell(page: Page, label: string): Promise<GridCell> {
  const position = await iconPosition(page, label);
  return {
    column: Math.round((position.x - DESKTOP_GRID.startX) / DESKTOP_GRID.columnGap),
    row: Math.round((position.y - DESKTOP_GRID.startY) / DESKTOP_GRID.rowGap),
  };
}

/** Drags an icon so its top-left lands inside the requested grid cell, snapped on drop. */
async function dragIconToCell(page: Page, label: string, cell: GridCell): Promise<void> {
  const { iconBox, layerBox } = await getIconBox(page, label);
  const grabX = iconBox.width / 2;
  const grabY = iconBox.height / 2;
  const target = gridPosition(cell);
  const dropX = layerBox.x + target.x + DROP_JITTER.x + grabX;
  const dropY = layerBox.y + target.y + DROP_JITTER.y + grabY;
  await page.mouse.move(iconBox.x + grabX, iconBox.y + grabY);
  await page.mouse.down();
  await page.mouse.move(dropX, dropY, { steps: 10 });
  await page.mouse.up();
}

test.describe("desktop icon grid", () => {
  test("icons snap to grid cells and occupied cells reject the drop", async ({ page }) => {
    await gotoDesktop(page);
    const targetCell: GridCell = { column: 4, row: 4 };
    const targetPosition = gridPosition(targetCell);

    await dragIconToCell(page, "Projects", targetCell);
    await expect.poll(() => iconPosition(page, "Projects")).toEqual(targetPosition);

    // Saved grid positions survive a reload.
    await page.reload();
    await expect(page.locator(".desktop-root")).toBeVisible();
    await expect.poll(() => iconPosition(page, "Projects")).toEqual(targetPosition);

    // Dropping another icon on that cell is rejected and leaves it where it was.
    const aboutBefore = await iconPosition(page, "About Me");
    await dragIconToCell(page, "About Me", targetCell);
    await expect(
      page.locator(".retro-notification").filter({ hasText: "Grid spot taken" }),
    ).toBeVisible();
    await expect.poll(() => iconPosition(page, "About Me")).toEqual(aboutBefore);
    await expect.poll(() => iconPosition(page, "Projects")).toEqual(targetPosition);

    // Keyboard alternative: Ctrl+Arrow moves a focused icon by one free grid cell.
    await page.locator('.desktop-icon[aria-label="Projects"]').focus();
    await page.keyboard.press("Control+ArrowDown");
    await expect
      .poll(() => iconPosition(page, "Projects"))
      .toEqual(gridPosition({ column: 4, row: 5 }));
  });

  test("main icons refuse the Recycle Bin and Clippy jokes about the resume", async ({
    page,
  }) => {
    await gotoDesktop(page);
    const resumeBefore = await iconPosition(page, "Resume");
    const binCell = await iconCell(page, "Recycle Bin");

    await dragIconToCell(page, "Resume", binCell);

    await expect(page.locator(".retro-notification")).toContainText("Can't delete this icon");
    await expect(page.locator(".clippy__bubble")).toContainText("You can't delete my resume!");
    await expect.poll(() => iconPosition(page, "Resume")).toEqual(resumeBefore);
    await expect(page.locator('.desktop-icon[aria-label="Resume"]')).toHaveCount(1);
    await expect(page.locator('.desktop-icon[aria-label="Recycle Bin"]')).toHaveCount(1);
  });

  test("a saved note dragged onto the Recycle Bin is deleted after confirmation", async ({
    page,
  }) => {
    await gotoDesktop(page, "/notepad");
    const notepad = appWindow(page, "Notepad");
    await expect(notepad).toBeVisible();
    await notepad.getByLabel("Note text").fill("Temporary note text");
    await notepad.getByRole("button", { name: "Save", exact: true }).click();
    const nameDialog = page.getByRole("dialog", { name: "Save note on desktop" });
    await expect(nameDialog).toBeVisible();
    await nameDialog.getByLabel("Note name").fill("Recycle me");
    await nameDialog.getByRole("button", { name: "Save to desktop" }).click();
    await expect(nameDialog).toHaveCount(0);
    await notepad.getByRole("button", { name: "Close Notepad" }).click();
    await expect(notepad).toHaveCount(0);

    const noteIcon = page.locator('.desktop-icon[aria-label="Recycle me"]');
    await expect(noteIcon).toBeVisible();
    await dragIconToCell(page, "Recycle me", await iconCell(page, "Recycle Bin"));

    const deleteDialog = page.getByRole("dialog", { name: "Delete note" });
    await expect(deleteDialog).toBeVisible();
    await expect(deleteDialog).toContainText("Recycle me");
    await deleteDialog.getByRole("button", { name: "Delete note" }).click();
    await expect(deleteDialog).toHaveCount(0);
    await expect(noteIcon).toHaveCount(0);

    // The deletion persists and the freed slot is reflected in Notepad.
    await page.reload();
    await expect(page.locator(".desktop-root")).toBeVisible();
    await expect(page.locator('.desktop-icon[aria-label="Recycle me"]')).toHaveCount(0);
    await openDesktopIcon(page, "Notepad");
    const reopened = appWindow(page, "Notepad");
    await expect(reopened).toBeVisible();
    await expect(reopened.getByText("0/3 saved")).toBeVisible();
  });
});
