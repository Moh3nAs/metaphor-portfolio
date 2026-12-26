export type ContactChannelId = "email" | "phone" | "location" | "linkedin" | "github";

export interface ContactChannel {
  id: ContactChannelId;
  label: string;
  value: string;
  href: string | null;
  copyable: boolean;
  /** `true` when the link opens an external site in a new tab. */
  external: boolean;
}

/** Public contact channels published on Mohsen's resume and supplied for the portfolio. */
export const contactChannels: ContactChannel[] = [
  {
    id: "email",
    label: "Email",
    value: "mohsen.aslani7@gmail.com",
    href: "mailto:mohsen.aslani7@gmail.com",
    copyable: true,
    external: false,
  },
  {
    id: "phone",
    label: "Phone",
    value: "0912-712-8516",
    href: "tel:+989127128516",
    copyable: true,
    external: false,
  },
  {
    id: "location",
    label: "Location",
    value: "Tehran, Iran",
    href: null,
    copyable: false,
    external: false,
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    value: "linkedin.com/in/mohsen-aslani-881004238",
    href: "https://www.linkedin.com/in/mohsen-aslani-881004238",
    copyable: false,
    external: true,
  },
  {
    id: "github",
    label: "GitHub",
    value: "github.com/Moh3nAs",
    href: "https://github.com/Moh3nAs",
    copyable: false,
    external: true,
  },
];

export const contactFormConfig = {
  title: "Send a message",
  description:
    "Messages are validated in the browser and on the server, then delivered by email. If email delivery is not configured on the server, the form says so instead of pretending to send.",
  maxMessageLength: 2000,
} as const;

/**
 * What visitors should read for a channel. External profiles are shown as
 * clickable labels ("LinkedIn", "GitHub") with the full URL only in `href`,
 * while direct values such as email and phone stay visible.
 */
export function getContactDisplayValue(channel: ContactChannel): string {
  return channel.external ? channel.label : channel.value;
}
