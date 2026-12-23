/**
 * Generates binary portfolio assets that cannot be produced in an SVG:
 *   - public/images/og-cover.png (1200 x 630) from public/images/og-cover.svg
 *   - public/resume/mohsen-aslani-resume.pdf from the print view of /resume
 *
 * It uses the locally installed Chrome through Playwright (no browser download)
 * and expects a production server to be running:
 *
 *   npm run build && npm run start -- -p 3100
 *   npm run assets:documents
 *
 * Override the server with ASSET_BASE_URL and the browser with CHROME_PATH.
 */
import { existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const baseUrl = (process.env.ASSET_BASE_URL ?? "http://127.0.0.1:3100").replace(/\/$/, "");
const chromePath =
  process.env.CHROME_PATH ?? "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe";

const ogSvg = resolve(root, "public/images/og-cover.svg");
const ogPng = resolve(root, "public/images/og-cover.png");
const resumePdf = resolve(root, "public/resume/mohsen-aslani-resume.pdf");

async function launchBrowser() {
  if (process.env.CHROME_PATH || existsSync(chromePath)) {
    return chromium.launch({ executablePath: chromePath, headless: true });
  }
  return chromium.launch({ channel: "chrome", headless: true });
}

async function main() {
  mkdirSync(dirname(ogPng), { recursive: true });
  mkdirSync(dirname(resumePdf), { recursive: true });

  const browser = await launchBrowser();
  try {
    const context = await browser.newContext({ viewport: { width: 1200, height: 630 } });
    const page = await context.newPage();

    // 1. Open Graph cover image rendered from the source SVG.
    await page.goto(pathToFileURL(ogSvg).href, { waitUntil: "load" });
    await page.screenshot({ path: ogPng, type: "png" });
    console.log(`Wrote ${ogPng}`);

    // 2. Resume PDF from the print-optimised server-rendered /resume page.
    await page.goto(`${baseUrl}/resume`, { waitUntil: "networkidle" });
    await page.emulateMedia({ media: "print" });
    await page.pdf({
      path: resumePdf,
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: "14mm", right: "14mm", bottom: "14mm", left: "14mm" },
    });
    console.log(`Wrote ${resumePdf}`);
    await context.close();
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error("Asset generation failed:", error);
  process.exitCode = 1;
});
