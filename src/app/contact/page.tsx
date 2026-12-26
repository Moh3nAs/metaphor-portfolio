import type { Metadata } from "next";
import Link from "next/link";
import { SeoPage } from "@/components/seo/SeoPage";
import { contactChannels, getContactDisplayValue } from "@/content/contact";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Contact",
  description:
    "Contact me, Mohsen Aslani, Front-End Developer: direct contact channels and a validated message form with honest delivery status.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <SeoPage>
      <h1>Contact</h1>
      <p className="max-w-[72ch]">
        Reach me by email, phone or LinkedIn, or use the message form in the Contact app. The form
        validates messages in the browser and on the server, rate-limits abuse and reports honestly
        if email delivery fails or is not configured.
      </p>

      <div className="seo-card">
        <h2>Direct channels</h2>
        <ul>
          {contactChannels.map((channel) => (
            <li key={channel.id}>
              <strong>{channel.label}:</strong>{" "}
              {channel.href ? (
                <a
                  href={channel.href}
                  target={channel.external ? "_blank" : undefined}
                  rel={channel.external ? "noopener noreferrer" : undefined}
                >
                  {getContactDisplayValue(channel)}
                </a>
              ) : (
                channel.value
              )}
            </li>
          ))}
        </ul>
      </div>

      <div className="seo-card">
        <h2>Message form</h2>
        <p>
          The form is part of the interactive Contact application at{" "}
          <Link href="/contact">/contact</Link>. Messages are sent to <code>POST /api/contact</code>{" "}
          and are only reported as sent when the email provider accepts them. If server credentials
          are missing, the API responds with <code>503 not_configured</code> and says so.
        </p>
      </div>

      <p className="mt-4">
        You can also read the <Link href="/resume">resume</Link> or browse{" "}
        <Link href="/projects">projects</Link> first.
      </p>
    </SeoPage>
  );
}
