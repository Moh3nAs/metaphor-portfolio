"use client";

import { AlertTriangle, CheckCircle2, Copy, Send } from "lucide-react";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { RetroButton, RetroInput, RetroTextarea } from "@/components/ui/RetroControls";
import { contactChannels, contactFormConfig } from "@/content/contact";
import {
  collectContactFieldErrors,
  contactFormSchema,
  contactResponseSchema,
  EMPTY_CONTACT_FORM,
  type ContactErrorCode,
  type ContactFieldErrors,
  type ContactFieldName,
  type ContactFormValues,
} from "@/features/contact/schema";
import { notify } from "@/stores/notificationStore";
import { cx } from "@/lib/cx";

const FIELD_ORDER: ContactFieldName[] = ["name", "email", "subject", "message"];

type SubmissionState =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "success"; message: string }
  | { kind: "error"; message: string; code?: ContactErrorCode };

const FIELD_META: Record<
  ContactFieldName,
  { label: string; type: string; autoComplete: string; placeholder: string }
> = {
  name: { label: "Your name", type: "text", autoComplete: "name", placeholder: "e.g. Alex Recruiter" },
  email: { label: "Email address", type: "email", autoComplete: "email", placeholder: "you@company.com" },
  subject: { label: "Subject", type: "text", autoComplete: "off", placeholder: "Role opportunity, project, question…" },
  message: { label: "Message", type: "text", autoComplete: "off", placeholder: "Tell Mohsen a little about the role, project or question…" },
};

/**
 * Contact: configured channels (never fake links) plus a message form that
 * validates in the browser, posts to /api/contact and reports the real server
 * outcome — including when email delivery has not been configured yet.
 */
export default function ContactApp() {
  const [values, setValues] = useState<ContactFormValues>(EMPTY_CONTACT_FORM);
  const [fieldErrors, setFieldErrors] = useState<ContactFieldErrors>({});
  const [submission, setSubmission] = useState<SubmissionState>({ kind: "idle" });
  const formRef = useRef<HTMLFormElement>(null);
  const errorSummaryRef = useRef<HTMLDivElement>(null);

  const isSubmitting = submission.kind === "submitting";
  const configuredChannels = contactChannels.filter((channel) => channel.value !== null);
  const placeholderChannels = contactChannels.filter((channel) => channel.value === null);

  const focusFirstInvalid = (errors: ContactFieldErrors) => {
    const firstField = FIELD_ORDER.find((field) => errors[field]);
    if (!firstField) return;
    formRef.current?.querySelector<HTMLElement>(`[name="${firstField}"]`)?.focus();
  };

  const handleChange = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const field = event.target.name as ContactFieldName | "website";
    const value = event.target.value;
    setValues((current) => ({ ...current, [field]: value }));
    if (field !== "website" && fieldErrors[field]) {
      setFieldErrors((current) => {
        if (!current[field]) return current;
        const next = { ...current };
        delete next[field];
        return next;
      });
    }
    if (submission.kind === "error") setSubmission({ kind: "idle" });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const parsed = contactFormSchema.safeParse(values);
    if (!parsed.success) {
      const errors = collectContactFieldErrors(parsed.error.issues);
      setFieldErrors(errors);
      setSubmission({
        kind: "error",
        code: "validation_error",
        message: "Please fix the highlighted fields before sending.",
      });
      focusFirstInvalid(errors);
      window.requestAnimationFrame(() => errorSummaryRef.current?.focus());
      return;
    }

    setFieldErrors({});
    setSubmission({ kind: "submitting" });

    let response: Response;
    try {
      response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
    } catch {
      setSubmission({
        kind: "error",
        message:
          "Could not reach the server. Check your internet connection and try again — your message was not sent.",
      });
      return;
    }

    let rawBody: unknown = null;
    try {
      rawBody = await response.json();
    } catch {
      rawBody = null;
    }
    const body = contactResponseSchema.safeParse(rawBody);

    if (!body.success) {
      setSubmission({
        kind: "error",
        message: `The server returned an unexpected response (HTTP ${response.status}). Your message was not sent.`,
      });
      return;
    }

    const result = body.data;
    if (result.fieldErrors) {
      const serverErrors: ContactFieldErrors = {};
      for (const field of FIELD_ORDER) {
        const message = result.fieldErrors[field];
        if (message) serverErrors[field] = message;
      }
      setFieldErrors(serverErrors);
      focusFirstInvalid(serverErrors);
    }

    if (result.ok && result.code === "sent" && response.ok) {
      setValues(EMPTY_CONTACT_FORM);
      setSubmission({ kind: "success", message: result.message });
      return;
    }

    setSubmission({ kind: "error", code: result.code, message: result.message });
  };

  const copyValue = async (value: string, label: string) => {
    try {
      if (!navigator.clipboard) throw new Error("Clipboard API unavailable");
      await navigator.clipboard.writeText(value);
      notify({ title: "Copied", message: `${label} copied to the clipboard.`, tone: "success" });
    } catch (error) {
      console.error("[contact] Clipboard copy failed.", error);
      notify({
        title: "Copy failed",
        message: `Could not copy ${label}. Select the text and copy it manually.`,
        tone: "error",
      });
    }
  };

  if (submission.kind === "success") {
    return (
      <div className="app-page">
        <div className="app-scroll">
          <header className="app-header">
            <p className="app-header__eyebrow">Contact</p>
            <h1 className="app-header__title">Message sent</h1>
          </header>
          <div className="app-section">
            <div
              role="status"
              className="app-card mx-auto max-w-lg space-y-3 p-5 text-center"
            >
              <CheckCircle2
                size={40}
                className="mx-auto"
                style={{ color: "var(--success)" }}
                aria-hidden="true"
              />
              <h2 className="font-pixel text-base">THANK YOU!</h2>
              <p className="text-sm leading-relaxed">{submission.message}</p>
              <RetroButton
                data-autofocus
                onClick={() => {
                  setSubmission({ kind: "idle" });
                  setValues(EMPTY_CONTACT_FORM);
                }}
              >
                Send another message
              </RetroButton>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-page">
      <div className="app-scroll">
        <header className="app-header">
          <p className="app-header__eyebrow">Contact</p>
          <h1 className="app-header__title">Let&apos;s talk</h1>
          <p className="app-header__description">
            Reach Mohsen for front-end roles, collaborations or questions about the projects in this
            portfolio.
          </p>
        </header>

        <div className="app-section grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <section aria-labelledby="contact-channels-heading" className="space-y-3">
            <h2 id="contact-channels-heading" className="font-pixel text-sm">
              CONTACT CHANNELS
            </h2>
            {configuredChannels.length === 0 ? (
              <div className="flex gap-2.5 border-2 border-dashed border-win-shadow bg-win-field p-3 text-sm">
                <AlertTriangle
                  size={18}
                  className="mt-0.5 shrink-0"
                  style={{ color: "var(--warning)" }}
                  aria-hidden="true"
                />
                <div className="space-y-1.5">
                  <p className="retro-badge retro-badge--warning">Not configured yet</p>
                  <p className="leading-relaxed">
                    Direct contact details (email, phone, social profiles) were not included in the
                    supplied brief, so no links are shown and nothing has been invented.
                  </p>
                  <p className="text-xs leading-relaxed text-win-muted">
                    The site owner can add them in{" "}
                    <code className="font-mono">src/content/contact.ts</code>. Until then, use the
                    message form if email delivery is configured on the server.
                  </p>
                </div>
              </div>
            ) : (
              <ul className="space-y-2">
                {configuredChannels.map((channel) => (
                  <li key={channel.id} className="app-card flex items-center gap-3 p-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold">{channel.label}</p>
                      {channel.href ? (
                        <a
                          href={channel.href}
                          className="retro-link break-all text-sm"
                          target={channel.external ? "_blank" : undefined}
                          rel={channel.external ? "noopener noreferrer" : undefined}
                        >
                          {channel.value}
                        </a>
                      ) : (
                        <p className="break-all text-sm">{channel.value}</p>
                      )}
                    </div>
                    {channel.copyable && channel.value ? (
                      <RetroButton
                        compact
                        aria-label={`Copy ${channel.label}`}
                        onClick={() => copyValue(channel.value ?? "", channel.label)}
                      >
                        <Copy size={13} aria-hidden="true" />
                        Copy
                      </RetroButton>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}

            <div className="app-card space-y-1.5 p-3 text-xs leading-relaxed text-win-muted">
              <p className="flex items-center gap-2 font-pixel text-[10px] text-win-text">
                <PixelIcon name="contact" size={18} />
                HOW THE FORM WORKS
              </p>
              <p>{contactFormConfig.description}</p>
              <p>
                Messages are validated identically in your browser and on the server, and requests
                are rate-limited to prevent abuse. No message is ever reported as sent unless the
                email service accepted it.
              </p>
            </div>

            {placeholderChannels.length > 0 && configuredChannels.length > 0 ? (
              <p className="text-xs text-win-muted">
                Some channels are still placeholders in{" "}
                <code className="font-mono">src/content/contact.ts</code>.
              </p>
            ) : null}
          </section>

          <section aria-labelledby="contact-form-heading" className="min-w-0">
            <div className="app-card">
              <h2 id="contact-form-heading" className="font-pixel text-sm">
                {contactFormConfig.title.toUpperCase()}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-win-muted">
                All fields are required. Your message is sent to the site owner&apos;s email service
                and is not stored in this browser.
              </p>

              {submission.kind === "error" ? (
                <div
                  ref={errorSummaryRef}
                  tabIndex={-1}
                  role="alert"
                  className="mt-3 flex gap-2.5 border-2 border-win-shadow bg-win-field p-3 text-sm"
                >
                  <AlertTriangle
                    size={18}
                    className="mt-0.5 shrink-0"
                    style={{ color: "var(--danger)" }}
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <p className="font-bold">
                      {submission.code === "not_configured"
                        ? "Email delivery is not configured"
                        : submission.code === "validation_error"
                          ? "Check the form"
                          : "Message not sent"}
                    </p>
                    <p className="leading-relaxed">{submission.message}</p>
                  </div>
                </div>
              ) : null}

              <form ref={formRef} noValidate onSubmit={handleSubmit} className="mt-3 space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  {(["name", "email"] as const).map((field) => {
                    const meta = FIELD_META[field];
                    const error = fieldErrors[field];
                    return (
                      <div key={field} className="min-w-0">
                        <label htmlFor={`contact-${field}`} className="mb-1 block text-xs font-bold">
                          {meta.label}
                        </label>
                        <RetroInput
                          id={`contact-${field}`}
                          name={field}
                          type={meta.type}
                          autoComplete={meta.autoComplete}
                          placeholder={meta.placeholder}
                          value={values[field]}
                          maxLength={field === "name" ? 80 : 254}
                          required
                          aria-invalid={error ? true : undefined}
                          aria-describedby={error ? `contact-${field}-error` : undefined}
                          onChange={handleChange}
                        />
                        {error ? (
                          <p
                            id={`contact-${field}-error`}
                            className="mt-1 text-xs font-bold"
                            style={{ color: "var(--danger)" }}
                          >
                            {error}
                          </p>
                        ) : null}
                      </div>
                    );
                  })}
                </div>

                <div>
                  <label htmlFor="contact-subject" className="mb-1 block text-xs font-bold">
                    {FIELD_META.subject.label}
                  </label>
                  <RetroInput
                    id="contact-subject"
                    name="subject"
                    type="text"
                    autoComplete="off"
                    placeholder={FIELD_META.subject.placeholder}
                    value={values.subject}
                    maxLength={120}
                    required
                    aria-invalid={fieldErrors.subject ? true : undefined}
                    aria-describedby={fieldErrors.subject ? "contact-subject-error" : undefined}
                    onChange={handleChange}
                  />
                  {fieldErrors.subject ? (
                    <p
                      id="contact-subject-error"
                      className="mt-1 text-xs font-bold"
                      style={{ color: "var(--danger)" }}
                    >
                      {fieldErrors.subject}
                    </p>
                  ) : null}
                </div>

                <div>
                  <div className="mb-1 flex items-baseline justify-between gap-2">
                    <label htmlFor="contact-message" className="block text-xs font-bold">
                      {FIELD_META.message.label}
                    </label>
                    <span
                      className={cx(
                        "font-mono text-[11px]",
                        values.message.length > contactFormConfig.maxMessageLength
                          ? "font-bold"
                          : "text-win-muted",
                      )}
                      style={
                        values.message.length > contactFormConfig.maxMessageLength
                          ? { color: "var(--danger)" }
                          : undefined
                      }
                    >
                      {values.message.length} / {contactFormConfig.maxMessageLength}
                    </span>
                  </div>
                  <RetroTextarea
                    id="contact-message"
                    name="message"
                    rows={6}
                    placeholder={FIELD_META.message.placeholder}
                    value={values.message}
                    maxLength={contactFormConfig.maxMessageLength + 100}
                    required
                    aria-invalid={fieldErrors.message ? true : undefined}
                    aria-describedby={
                      fieldErrors.message ? "contact-message-error contact-message-hint" : "contact-message-hint"
                    }
                    onChange={handleChange}
                  />
                  {fieldErrors.message ? (
                    <p
                      id="contact-message-error"
                      className="mt-1 text-xs font-bold"
                      style={{ color: "var(--danger)" }}
                    >
                      {fieldErrors.message}
                    </p>
                  ) : null}
                  <p id="contact-message-hint" className="mt-1 text-[11px] text-win-muted">
                    At least 20 characters. Please don&apos;t include passwords or sensitive personal
                    data.
                  </p>
                </div>

                {/* Honeypot: hidden from people and assistive technology; bots tend to fill it. */}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="contact-website">Leave this field empty</label>
                  <input
                    id="contact-website"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={values.website}
                    onChange={handleChange}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <RetroButton type="submit" disabled={isSubmitting}>
                    <Send size={14} aria-hidden="true" />
                    {isSubmitting ? "Sending…" : "Send message"}
                  </RetroButton>
                  {isSubmitting ? (
                    <span className="text-xs text-win-muted" role="status">
                      Contacting the server…
                    </span>
                  ) : null}
                </div>
              </form>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
