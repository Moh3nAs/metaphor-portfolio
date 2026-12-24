import { expect, test, type Page } from "@playwright/test";
import { appWindow, gotoDesktop } from "./helpers";

const validMessage = {
  name: "Alex Recruiter",
  email: "alex@example.com",
  subject: "Front-end role",
  message: "Hello Mohsen, I would love to discuss a front-end opportunity with you.",
};

async function fillContactForm(page: Page): Promise<void> {
  const contact = appWindow(page, "Contact");
  await contact.getByLabel("Your name", { exact: true }).fill(validMessage.name);
  await contact.getByLabel("Email address", { exact: true }).fill(validMessage.email);
  await contact.getByLabel("Subject", { exact: true }).fill(validMessage.subject);
  await contact.getByLabel("Message", { exact: true }).fill(validMessage.message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function fieldError(body: unknown, field: string): string {
  if (!isRecord(body) || !isRecord(body.fieldErrors)) return "";
  const message = body.fieldErrors[field];
  return typeof message === "string" ? message : "";
}

function messageOf(body: unknown): string {
  if (!isRecord(body) || typeof body.message !== "string") return "";
  return body.message;
}

test.describe("contact form and API", () => {
  test("blocks invalid submissions in the browser and focuses the first invalid field", async ({
    page,
  }) => {
    let postCount = 0;
    page.on("request", (request) => {
      if (request.method() === "POST" && request.url().includes("/api/contact")) postCount += 1;
    });

    await gotoDesktop(page, "/contact");
    const contact = appWindow(page, "Contact");
    await contact.getByRole("button", { name: /send message/i }).click();

    const name = contact.getByLabel("Your name", { exact: true });
    await expect(name).toHaveAttribute("aria-invalid", "true");
    await expect(name).toHaveAccessibleDescription(/at least 2 characters/i);
    await expect(name).toBeFocused();
    await expect(contact.getByLabel("Message", { exact: true })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await expect(contact.getByRole("alert")).toContainText("Check the form");
    expect(postCount).toBe(0);
  });

  test("reports honestly when email delivery is not configured on the server", async ({
    page,
  }) => {
    test.skip(
      Boolean(process.env.E2E_BASE_URL),
      "The managed test server blanks email credentials; an external server may be configured.",
    );
    await gotoDesktop(page, "/contact");
    const contact = appWindow(page, "Contact");
    await fillContactForm(page);

    const [response] = await Promise.all([
      page.waitForResponse(
        (candidate) =>
          candidate.url().endsWith("/api/contact") && candidate.request().method() === "POST",
      ),
      contact.getByRole("button", { name: /send message/i }).click(),
    ]);
    expect(response.status()).toBe(503);
    const payload: unknown = await response.json();
    expect(payload).toMatchObject({ ok: false, code: "not_configured" });

    const alert = contact.getByRole("alert");
    await expect(alert).toBeVisible();
    await expect(alert).toContainText("Email delivery is not configured");
    await expect(alert).toContainText("NOT sent");
    await expect(contact.getByLabel("Your name", { exact: true })).toHaveValue(validMessage.name);
    await expect(contact.getByLabel("Message", { exact: true })).toHaveValue(validMessage.message);
  });

  test("API answers GET with 405 and malformed or invalid submissions with 400", async ({
    request,
  }) => {
    const getResponse = await request.get("/api/contact");
    expect(getResponse.status()).toBe(405);
    expect(getResponse.headers()["allow"]).toBe("POST");
    expect(await getResponse.json()).toMatchObject({ ok: false, code: "method_not_allowed" });

    const badJson = await request.post("/api/contact", {
      headers: { "Content-Type": "application/json" },
      data: Buffer.from("{definitely not json", "utf8"),
    });
    expect(badJson.status()).toBe(400);
    expect(await badJson.json()).toMatchObject({ ok: false, code: "invalid_json" });

    const invalidPayload = await request.post("/api/contact", {
      data: { name: "A", email: "not-an-email", subject: "", message: "too short", website: "" },
    });
    expect(invalidPayload.status()).toBe(400);
    const invalidBody: unknown = await invalidPayload.json();
    expect(invalidBody).toMatchObject({ ok: false, code: "validation_error" });
    expect(fieldError(invalidBody, "name")).toMatch(/at least 2 characters/i);
    expect(fieldError(invalidBody, "email")).toMatch(/valid email address/i);
  });

  test("API quietly rejects honeypot submissions as spam", async ({ request }) => {
    const response = await request.post("/api/contact", {
      data: { ...validMessage, website: "https://spam.example" },
    });
    expect(response.status()).toBe(400);
    const body: unknown = await response.json();
    expect(body).toMatchObject({ ok: false, code: "spam_detected" });
    expect(messageOf(body)).not.toMatch(/sent successfully/i);
  });
});
