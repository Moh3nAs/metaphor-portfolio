import type { Metadata } from "next";
import { absoluteUrl, siteConfig } from "@/config/site";

export interface PageMetadataInput {
  title: string;
  description: string;
  /** Site-relative path such as "/about". Used for canonical and OG URLs. */
  path: string;
  /** Set to false for pages that must not be indexed (e.g. /secret). */
  index?: boolean;
  type?: "website" | "article";
}

/**
 * Builds consistent per-page metadata: unique title (through the root
 * template), description, canonical URL, Open Graph and Twitter card.
 */
export function buildPageMetadata({
  title,
  description,
  path,
  index = true,
  type = "website",
}: PageMetadataInput): Metadata {
  const url = absoluteUrl(path);
  const socialTitle = `${title} | ${siteConfig.shortName}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: index
      ? { index: true, follow: true }
      : { index: false, follow: true, googleBot: { index: false, follow: true } },
    openGraph: {
      type,
      locale: siteConfig.locale,
      url,
      siteName: siteConfig.shortName,
      title: socialTitle,
      description,
      images: [
        {
          url: siteConfig.ogImage,
          width: siteConfig.ogImageWidth,
          height: siteConfig.ogImageHeight,
          alt: `${siteConfig.name} — ${siteConfig.role}, ${siteConfig.shortName} portfolio`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: [siteConfig.ogImage],
    },
  };
}

/** Serialises JSON-LD safely for inline embedding in a script element. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
