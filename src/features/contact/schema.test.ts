import { describe, expect, it } from "vitest";
import {
  CONTACT_ERROR_CODES,
  CONTACT_FIELD_LIMITS,
  collectContactFieldErrors,
  contactFormSchema,
  contactResponseSchema,
  statusForContactCode,
} from "@/features/contact/schema";

const validInput = {
  name: "  Alex Recruiter  ",
  email: " alex@example.com ",
  subject: "  Front-end role  ",
  message: "Hello Mohsen, I would love to talk about a front-end opportunity.",
  website: "",
};

describe("Contact schema", () => {
  it("accepts and trims a valid message", () => {
    const result = contactFormSchema.safeParse(validInput);
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data).toEqual({
      name: "Alex Recruiter",
      email: "alex@example.com",
      subject: "Front-end role",
      message: "Hello Mohsen, I would love to talk about a front-end opportunity.",
      website: "",
    });
  });

  it("defaults the honeypot field when omitted", () => {
    const { website: _ignored, ...withoutWebsite } = validInput;
    void _ignored;
    const result = contactFormSchema.safeParse(withoutWebsite);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.website).toBe("");
  });

  it("rejects empty and malformed fields with readable messages", () => {
    const result = contactFormSchema.safeParse({
      name: " ",
      email: "not-an-email",
      subject: "hi",
      message: "too short",
      website: "",
    });
    expect(result.success).toBe(false);
    if (result.success) return;
    const errors = collectContactFieldErrors(result.error.issues);
    expect(errors.name).toContain("at least 2 characters");
    expect(errors.email).toContain("valid email address");
    expect(errors.subject).toContain("at least 3 characters");
    expect(errors.message).toContain("at least 20 characters");
  });

  it("enforces maximum lengths and field limits", () => {
    expect(
      contactFormSchema.safeParse({
        ...validInput,
        name: "a".repeat(CONTACT_FIELD_LIMITS.nameMax + 1),
      }).success,
    ).toBe(false);
    expect(
      contactFormSchema.safeParse({
        ...validInput,
        subject: "a".repeat(CONTACT_FIELD_LIMITS.subjectMax + 1),
      }).success,
    ).toBe(false);
    expect(
      contactFormSchema.safeParse({
        ...validInput,
        message: "a".repeat(CONTACT_FIELD_LIMITS.messageMax + 1),
      }).success,
    ).toBe(false);
    expect(
      contactFormSchema.safeParse({ ...validInput, email: `${"a".repeat(250)}@example.com` })
        .success,
    ).toBe(false);
  });

  it("passes honeypot content through so the API can reject it as spam", () => {
    const result = contactFormSchema.safeParse({ ...validInput, website: "https://spam.example" });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.website).toBe("https://spam.example");
  });

  it("collects only the first error per contact field", () => {
    const errors = collectContactFieldErrors([
      { path: ["email"], message: "first" },
      { path: ["email"], message: "second" },
      { path: ["website"], message: "ignored" },
      { path: ["other"], message: "ignored" },
      { path: ["message"], message: "message issue" },
    ]);
    expect(errors).toEqual({ email: "first", message: "message issue" });
  });

  it("maps every error code to a stable HTTP status", () => {
    expect(statusForContactCode("sent")).toBe(200);
    expect(statusForContactCode("validation_error")).toBe(400);
    expect(statusForContactCode("spam_detected")).toBe(400);
    expect(statusForContactCode("invalid_json")).toBe(400);
    expect(statusForContactCode("rate_limited")).toBe(429);
    expect(statusForContactCode("not_configured")).toBe(503);
    expect(statusForContactCode("delivery_failed")).toBe(502);
    for (const code of CONTACT_ERROR_CODES) {
      expect(statusForContactCode(code)).toBeGreaterThanOrEqual(200);
    }
    expect(
      contactResponseSchema.safeParse({ ok: true, code: "sent", message: "Sent" }).success,
    ).toBe(true);
    expect(
      contactResponseSchema.safeParse({ ok: false, code: "unknown", message: "No" }).success,
    ).toBe(false);
  });
});
