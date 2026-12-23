// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/contact/route";

const validMessage = {
  name: "Alex Recruiter",
  email: "alex@example.com",
  subject: "Front-end role",
  message: "Hello Mohsen, I would love to discuss a front-end opportunity with you.",
  website: "",
};

const ENDPOINT = "http://localhost/api/contact";

function postRequest(body: unknown, ip = "203.0.113.10"): Request {
  return new Request(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  return (await response.json()) as Record<string, unknown>;
}

describe("Contact API route", () => {
  beforeEach(() => {
    Reflect.deleteProperty(globalThis, "__mohsenContactRateLimiter");
    vi.stubEnv("RESEND_API_KEY", undefined);
    vi.stubEnv("CONTACT_TO_EMAIL", undefined);
    vi.stubEnv("CONTACT_FROM_EMAIL", undefined);
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("rejects non-POST methods", async () => {
    const response = GET();
    expect(response.status).toBe(405);
    expect(response.headers.get("Allow")).toBe("POST");
    expect(await readJson(response)).toMatchObject({ ok: false, code: "method_not_allowed" });
  });

  it("rejects malformed JSON with a helpful error", async () => {
    const response = await POST(postRequest("{broken"));
    expect(response.status).toBe(400);
    expect(await readJson(response)).toMatchObject({
      ok: false,
      code: "invalid_json",
    });
  });

  it("returns field errors for invalid input", async () => {
    const response = await POST(
      postRequest({ ...validMessage, name: "A", email: "nope", message: "short" }),
    );
    expect(response.status).toBe(400);
    const body = await readJson(response);
    expect(body).toMatchObject({ ok: false, code: "validation_error" });
    expect(body.fieldErrors).toMatchObject({
      name: expect.stringContaining("at least 2 characters"),
      email: expect.stringContaining("valid email address"),
      message: expect.stringContaining("at least 20 characters"),
    });
  });

  it("silently rejects honeypot submissions as spam", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const response = await POST(
      postRequest({ ...validMessage, website: "https://spam.example" }),
    );
    expect(response.status).toBe(400);
    expect(await readJson(response)).toMatchObject({ ok: false, code: "spam_detected" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("is explicit when email delivery is not configured", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const response = await POST(postRequest(validMessage));
    expect(response.status).toBe(503);
    const body = await readJson(response);
    expect(body).toMatchObject({ ok: false, code: "not_configured" });
    expect(body.message).toContain("NOT sent");
    expect(body.message).toContain("RESEND_API_KEY");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends through the provider when configured and reports success", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_key");
    vi.stubEnv("CONTACT_TO_EMAIL", "owner@example.com");
    vi.stubEnv("CONTACT_FROM_EMAIL", "portfolio@example.com");
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: "email_123" }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(postRequest(validMessage));
    expect(response.status).toBe(200);
    expect(await readJson(response)).toMatchObject({ ok: true, code: "sent" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.method).toBe("POST");
    expect(init.headers).toMatchObject({ Authorization: "Bearer re_test_key" });
    const payload = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(payload).toMatchObject({
      from: "portfolio@example.com",
      to: ["owner@example.com"],
      reply_to: "alex@example.com",
      subject: "[Portfolio] Front-end role",
    });
    expect(String(payload.text)).toContain("Alex Recruiter <alex@example.com>");
  });

  it("reports provider rejections as delivery failures", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_key");
    vi.stubEnv("CONTACT_TO_EMAIL", "owner@example.com");
    vi.stubEnv("CONTACT_FROM_EMAIL", "portfolio@example.com");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("provider down", { status: 500 })),
    );
    const response = await POST(postRequest(validMessage));
    expect(response.status).toBe(502);
    expect(await readJson(response)).toMatchObject({ ok: false, code: "delivery_failed" });
  });

  it("reports network failures as delivery failures", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_key");
    vi.stubEnv("CONTACT_TO_EMAIL", "owner@example.com");
    vi.stubEnv("CONTACT_FROM_EMAIL", "portfolio@example.com");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")));
    const response = await POST(postRequest(validMessage));
    expect(response.status).toBe(502);
    expect(await readJson(response)).toMatchObject({ ok: false, code: "delivery_failed" });
  });

  it("rate limits repeated requests from the same client", async () => {
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      const response = await POST(postRequest(validMessage, "198.51.100.7"));
      expect(response.status).toBe(503);
    }
    const limited = await POST(postRequest(validMessage, "198.51.100.7"));
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get("Retry-After"))).toBeGreaterThan(0);
    const body = await readJson(limited);
    expect(body).toMatchObject({ ok: false, code: "rate_limited" });
    expect(typeof body.retryAfterSeconds).toBe("number");

    const otherClient = await POST(postRequest(validMessage, "198.51.100.8"));
    expect(otherClient.status).toBe(503);
  });
});
