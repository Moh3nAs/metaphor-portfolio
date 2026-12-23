export type ContactChannelId = "email" | "phone" | "location" | "linkedin" | "github";

export interface ContactChannel {
  id: ContactChannelId;
  label: string;
  /** `null` means the value has not been configured yet. Never rendered as a link. */
  value: string | null;
  href: string | null;
  placeholder: string;
  copyable: boolean;
  /** Optional `mailto:` / external hint shown when configured. */
  external: boolean;
}

/**
 * Contact details were NOT included in the supplied brief.
 * Add real values here (or configure the contact form in `.env`) before launch.
 * A channel with `value: null` is shown as an explicit placeholder, never as a
 * fake `mailto:` or broken link.
 */
export const contactChannels: ContactChannel[] = [
  {
    id: "email",
    label: "Email",
    value: null,
    href: null,
    placeholder: "Add your public email in src/content/contact.ts",
    copyable: true,
    external: false,
  },
  {
    id: "phone",
    label: "Phone",
    value: null,
    href: null,
    placeholder: "Add a public phone number (or keep this hidden)",
    copyable: true,
    external: false,
  },
  {
    id: "location",
    label: "Location",
    value: null,
    href: null,
    placeholder: "Add city / country in src/content/contact.ts",
    copyable: false,
    external: false,
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    value: null,
    href: null,
    placeholder: "Add your LinkedIn profile URL",
    copyable: false,
    external: true,
  },
  {
    id: "github",
    label: "GitHub",
    value: null,
    href: null,
    placeholder: "Add your GitHub profile URL",
    copyable: false,
    external: true,
  },
];

export const contactFormConfig = {
  title: "Send a message",
  description:
    "Messages are validated in the browser and on the server. Delivery requires RESEND_API_KEY, CONTACT_TO_EMAIL and CONTACT_FROM_EMAIL on the server.",
  maxMessageLength: 2000,
} as const;
