import type { Metadata, Viewport } from "next";
import { Silkscreen, Vazirmatn } from "next/font/google";
import type { ReactNode } from "react";
import { absoluteUrl, siteConfig } from "@/config/site";
import { profile } from "@/content/profile";
import { skills } from "@/content/skills";
import { serializeJsonLd } from "@/lib/seo";
import { OSShell } from "@/os/shell/OSShell";
import "./globals.css";

const silkscreen = Silkscreen({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-silkscreen",
  display: "swap",
});

const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  variable: "--font-vazirmatn",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.title,
    template: `%s | ${siteConfig.shortName}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.shortName,
  authors: [{ name: siteConfig.name, url: siteConfig.url }],
  creator: siteConfig.name,
  publisher: siteConfig.name,
  keywords: [
    "Mohsen Aslani",
    "Front-End Developer",
    "Next.js",
    "React",
    "TypeScript",
    "portfolio",
    "Windows 98",
    "bilingual interfaces",
    "Persian",
    "English",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: siteConfig.locale,
    url: "/",
    siteName: siteConfig.shortName,
    title: siteConfig.title,
    description: siteConfig.description,
    images: [
      {
        url: siteConfig.ogImage,
        width: siteConfig.ogImageWidth,
        height: siteConfig.ogImageHeight,
        alt: `${siteConfig.name} — ${siteConfig.role}, Mohsen OS 98 portfolio`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.title,
    description: siteConfig.description,
    images: [siteConfig.ogImage],
  },
  robots: {
    index: true,
    follow: true,
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: siteConfig.themeColor,
  colorScheme: "light dark",
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": `${siteConfig.url}/#person`,
      name: siteConfig.name,
      alternateName: siteConfig.persianName,
      url: siteConfig.url,
      jobTitle: siteConfig.role,
      description: profile.shortBio,
      knowsAbout: skills.map((skill) => skill.name),
      knowsLanguage: ["en"],
      image: absoluteUrl("/images/developer-desk.svg"),
    },
    {
      "@type": "WebSite",
      "@id": `${siteConfig.url}/#website`,
      url: siteConfig.url,
      name: siteConfig.shortName,
      alternateName: `${siteConfig.name} Portfolio`,
      description: siteConfig.description,
      inLanguage: "en",
      publisher: { "@id": `${siteConfig.url}/#person` },
    },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      dir="ltr"
      className={`${silkscreen.variable} ${vazirmatn.variable}`}
      suppressHydrationWarning
    >
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
        />
        {/*
          Server-rendered portfolio content. Search engines, no-JavaScript
          visitors and the print stylesheet read this layer; OSShell covers it
          with the interactive desktop once JavaScript has loaded.
        */}
        <div id="seo-fallback">{children}</div>
        <OSShell />
      </body>
    </html>
  );
}
