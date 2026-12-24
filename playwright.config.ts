import { existsSync } from "node:fs";
import { defineConfig } from "@playwright/test";

const E2E_PORT = 3101;
const baseURL = process.env.E2E_BASE_URL ?? `http://127.0.0.1:${E2E_PORT}`;

/**
 * Playwright's bundled browser download is blocked in some environments, so
 * the suite prefers an installed Chrome/Edge (or CHROME_PATH) and falls back
 * to Playwright's own Chromium when none is found.
 */
const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
];

const executablePath = CHROME_CANDIDATES.find(
  (candidate): candidate is string => typeof candidate === "string" && existsSync(candidate),
);

export default defineConfig({
  testDir: "./e2e",
  outputDir: "test-results",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: {
    baseURL,
    browserName: "chromium",
    headless: true,
    viewport: { width: 1280, height: 800 },
    actionTimeout: 15_000,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    launchOptions: executablePath ? { executablePath } : {},
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `npm run start -- -p ${E2E_PORT}`,
        url: baseURL,
        // Always launch a fresh server on its own port. Email credentials are
        // blanked for the test process so the suite never sends real messages,
        // even when the developer has a configured .env.local.
        reuseExistingServer: false,
        timeout: 120_000,
        env: {
          RESEND_API_KEY: "",
          CONTACT_TO_EMAIL: "",
          CONTACT_FROM_EMAIL: "",
        },
      },
});
