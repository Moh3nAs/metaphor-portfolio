import { z } from "zod";

export const CONTACT_FIELD_LIMITS = {
  nameMin: 2,
  nameMax: 80,
  emailMax: 254,
  subjectMin: 3,
  subjectMax: 120,
  messageMin: 20,
  messageMax: 2000,
} as const;

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Shared by the browser form and the /api/contact route so both sides enforce
 * exactly the same rules. `website` is a honeypot field that is hidden from
 * people and must stay empty.
 */
export const contactFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(CONTACT_FIELD_LIMITS.nameMin, "Please enter your name (at least 2 characters).")
    .max(CONTACT_FIELD_LIMITS.nameMax, "Name must be 80 characters or fewer."),
  email: z
    .string()
    .trim()
    .min(1, "Please enter your email address.")
    .max(CONTACT_FIELD_LIMITS.emailMax, "Email must be 254 characters or fewer.")
    .regex(emailPattern, "Please enter a valid email address, such as name@example.com."),
  subject: z
    .string()
    .trim()
    .min(CONTACT_FIELD_LIMITS.subjectMin, "Please add a subject (at least 3 characters).")
    .max(CONTACT_FIELD_LIMITS.subjectMax, "Subject must be 120 characters or fewer."),
  message: z
    .string()
    .trim()
    .min(
      CONTACT_FIELD_LIMITS.messageMin,
      "Please write at least 20 characters so there is enough context to reply.",
    )
    .max(CONTACT_FIELD_LIMITS.messageMax, "Message must be 2,000 characters or fewer."),
  // The field accepts a value so the API (not client validation) can recognise
  // and quietly reject bot submissions as spam.
  website: z.string().max(500).optional().default(""),
});

export type ContactFieldName = "name" | "email" | "subject" | "message";

export type ContactFieldErrors = Partial<Record<ContactFieldName, string>>;

export interface ContactFormValues {
  name: string;
  email: string;
  subject: string;
  message: string;
  website: string;
}

export const EMPTY_CONTACT_FORM: ContactFormValues = {
  name: "",
  email: "",
  subject: "",
  message: "",
  website: "",
};

export function collectContactFieldErrors(
  issues: ReadonlyArray<{ path: readonly PropertyKey[]; message: string }>,
): ContactFieldErrors {
  const errors: ContactFieldErrors = {};
  for (const issue of issues) {
    const field = issue.path[0];
    if (
      (field === "name" || field === "email" || field === "subject" || field === "message") &&
      errors[field] === undefined
    ) {
      errors[field] = issue.message;
    }
  }
  return errors;
}

export const CONTACT_ERROR_CODES = [
  "sent",
  "validation_error",
  "spam_detected",
  "invalid_json",
  "rate_limited",
  "not_configured",
  "delivery_failed",
] as const;

export type ContactErrorCode = (typeof CONTACT_ERROR_CODES)[number];

export const contactResponseSchema = z.object({
  ok: z.boolean(),
  code: z.enum(CONTACT_ERROR_CODES),
  message: z.string(),
  fieldErrors: z.record(z.string(), z.string()).optional(),
  retryAfterSeconds: z.number().int().positive().optional(),
});

export type ContactResponse = z.infer<typeof contactResponseSchema>;

export function statusForContactCode(code: ContactErrorCode): number {
  switch (code) {
    case "sent":
      return 200;
    case "validation_error":
    case "spam_detected":
    case "invalid_json":
      return 400;
    case "rate_limited":
      return 429;
    case "not_configured":
      return 503;
    case "delivery_failed":
      return 502;
  }
}
