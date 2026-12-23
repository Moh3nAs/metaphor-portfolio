import type { Metadata } from "next";
import Link from "next/link";
import { SeoPage } from "@/components/seo/SeoPage";
import { contactChannels } from "@/content/contact";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Contact",
  description:
    "Get in touch with Mohsen Aslani, Front-End Developer. Contact channels and a validated message form with honest delivery status.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <SeoPage>
      <h1>Contact</h1>
      <p className="max-w-[72ch]">
        The best way to reach Mohsen is the message form in the Contact app. It validates your
        message in the browser and on the server, rate-limits abuse and reports honestly when
        email delivery has not been configured yet.
      </p>

      <div className="seo-card">
        <h2>Direct channels</h2>
        <ul>
          {contactChannels.map((channel) => (
            <li key={channel.id}>
              <strong>{channel.label}:</strong>{" "}
              {channel.value === null ? (
                <em>Not configured yet — {channel.placeholder}</em>
              ) : channel.href ? (
                <a
                  href={channel.href}
                  target={channel.external ? "_blank" : undefined}
                  rel={channel.external ? "noopener noreferrer" : undefined}
                >
                  {channel.value}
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
          and are only reported as sent when the email provider accepts them. Without server
          credentials the API responds with <code>503 not_configured</code> and tells you so.
        </p>
      </div>

      <p className="mt-4">
        You can also read the <Link href="/resume">resume</Link> or browse{" "}
        <Link href="/projects">projects</Link> first.
      </p>
    </SeoPage>
  );
}
