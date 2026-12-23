import { NextResponse } from "next/server";
import {
  collectContactFieldErrors,
  contactFormSchema,
  statusForContactCode,
  type ContactResponse,
} from "@/features/contact/schema";
import { FixedWindowRateLimiter, getClientKey } from "@/features/contact/rate-limit";

export const runtime = "nodejs";

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;
const RESEND_ENDPOINT = "https://api.resend.com/emails";
const DELIVERY_TIMEOUT_MS = 10_000;

// Keep the limiter across hot reloads in development without leaking it into
// module-scope mutable state that is hard to reason about.
const globalForContact = globalThis as typeof globalThis & {
  __mohsenContactRateLimiter?: FixedWindowRateLimiter;
};

function getRateLimiter(): FixedWindowRateLimiter {
  if (!globalForContact.__mohsenContactRateLimiter) {
    globalForContact.__mohsenContactRateLimiter = new FixedWindowRateLimiter({
      windowMs: RATE_LIMIT_WINDOW_MS,
      maxRequests: RATE_LIMIT_MAX_REQUESTS,
    });
  }
  return globalForContact.__mohsenContactRateLimiter;
}

function jsonResponse(body: ContactResponse, status: number, extraHeaders?: Record<string, string>) {
  return NextResponse.json(body, { status, headers: extraHeaders });
}

function readDeliveryConfig():
  | { ok: true; apiKey: string; to: string; from: string }
  | { ok: false; missing: string[] } {
  const apiKey = process.env.RESEND_API_KEY?.trim() ?? "";
  const to = process.env.CONTACT_TO_EMAIL?.trim() ?? "";
  const from = process.env.CONTACT_FROM_EMAIL?.trim() ?? "";
  const missing: string[] = [];
  if (!apiKey) missing.push("RESEND_API_KEY");
  if (!to) missing.push("CONTACT_TO_EMAIL");
  if (!from) missing.push("CONTACT_FROM_EMAIL");
  if (missing.length > 0) return { ok: false, missing };
  return { ok: true, apiKey, to, from };
}

export async function POST(request: Request) {
  const limiter = getRateLimiter();
  const clientKey = getClientKey(request.headers);
  const limit = limiter.consume(clientKey);
  if (!limit.allowed) {
    return jsonResponse(
      {
        ok: false,
        code: "rate_limited",
        message: `Too many messages from this connection. Please try again in ${limit.retryAfterSeconds} seconds.`,
        retryAfterSeconds: limit.retryAfterSeconds,
      },
      statusForContactCode("rate_limited"),
      { "Retry-After": String(limit.retryAfterSeconds) },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse(
      {
        ok: false,
        code: "invalid_json",
        message: "The request body could not be read. Please reload the page and try again.",
      },
      statusForContactCode("invalid_json"),
    );
  }

  const parsed = contactFormSchema.safeParse(payload);
  if (!parsed.success) {
    return jsonResponse(
      {
        ok: false,
        code: "validation_error",
        message: "Please fix the highlighted fields and try again.",
        fieldErrors: collectContactFieldErrors(parsed.error.issues),
      },
      statusForContactCode("validation_error"),
    );
  }

  const values = parsed.data;
  if (values.website.length > 0) {
    // Honeypot field was filled in: almost certainly a bot. Nothing is sent.
    return jsonResponse(
      {
        ok: false,
        code: "spam_detected",
        message: "Your message could not be sent because it failed the spam check.",
      },
      statusForContactCode("spam_detected"),
    );
  }

  const config = readDeliveryConfig();
  if (!config.ok) {
    console.warn(
      `[contact] Delivery is not configured (missing: ${config.missing.join(", ")}). The message was not sent.`,
    );
    return jsonResponse(
      {
        ok: false,
        code: "not_configured",
        message:
          "The contact form is not connected to an email service yet, so your message was NOT sent. The site owner needs to set RESEND_API_KEY, CONTACT_TO_EMAIL and CONTACT_FROM_EMAIL.",
      },
      statusForContactCode("not_configured"),
    );
  }

  const emailText = [
    `New portfolio message from ${values.name} <${values.email}>`,
    "",
    `Subject: ${values.subject}`,
    "",
    values.message,
    "",
    "—",
    "Sent from the Mohsen OS 98 contact form.",
  ].join("\n");

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: config.from,
        to: [config.to],
        reply_to: values.email,
        subject: `[Portfolio] ${values.subject}`,
        text: emailText,
      }),
      signal: AbortSignal.timeout(DELIVERY_TIMEOUT_MS),
    });

    if (!response.ok) {
      const details = await response.text().catch(() => "");
      console.error(
        `[contact] Email provider rejected the message (status ${response.status}): ${details.slice(0, 300)}`,
      );
      return jsonResponse(
        {
          ok: false,
          code: "delivery_failed",
          message:
            "The email service rejected the message, so it was not sent. Please try again later.",
        },
        statusForContactCode("delivery_failed"),
      );
    }
  } catch (error) {
    console.error("[contact] Email delivery failed.", error);
    return jsonResponse(
      {
        ok: false,
        code: "delivery_failed",
        message:
          "The message could not be delivered because the email service is unreachable. Please try again later.",
      },
      statusForContactCode("delivery_failed"),
    );
  }

  return jsonResponse(
    {
      ok: true,
      code: "sent",
      message: "Thank you! Your message was sent successfully.",
    },
    statusForContactCode("sent"),
  );
}

export function GET() {
  return NextResponse.json(
    { ok: false, code: "method_not_allowed", message: "Use POST to send a message." },
    { status: 405, headers: { Allow: "POST" } },
  );
}
