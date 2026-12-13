import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { profile, SITE_URL } from "@/content/profile";
import { PREFS_SCRIPT } from "@/lib/prefs";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { Overlays } from "@/components/site/Overlays";
import { personJsonLd } from "@/lib/seo";

const mona = localFont({
  src: "./fonts/mona-sans-latin.woff2",
  variable: "--font-mona",
  display: "swap",
  weight: "200 900",
  declarations: [{ prop: "font-stretch", value: "75% 125%" }],
});
const mono = localFont({
  src: "./fonts/jetbrains-mono-latin.woff2",
  variable: "--font-jetbrains",
  display: "swap",
  weight: "400 500",
  adjustFontFallback: false,
});
const display = localFont({
  src: "./fonts/space-grotesk-latin.woff2",
  variable: "--font-space",
  display: "swap",
  weight: "300 700",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${profile.name} — Applied AI Engineer, Agentic AI and RAG`,
    template: `%s — ${profile.name}`,
  },
  description: profile.seoDescription,
  applicationName: "Mahin — Intelligence in Motion",
  authors: [{ name: profile.name, url: SITE_URL }],
  creator: profile.name,
  alternates: { canonical: "/" },
  openGraph: {
    type: "profile",
    siteName: "Mahin — Intelligence in Motion",
    title: `${profile.name} — Applied AI Engineer`,
    description: profile.seoDescription,
    url: "/",
    locale: "en_US",
    firstName: "Mohamad Mahin",
    lastName: "Shaikh",
  },
  twitter: { card: "summary_large_image", title: `${profile.name} — Applied AI Engineer`, description: profile.seoDescription },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#151211" },
    { media: "(prefers-color-scheme: light)", color: "#f8f1e7" },
  ],
  colorScheme: "dark light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${mona.variable} ${mono.variable} ${display.variable} antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREFS_SCRIPT }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd()) }}
        />
      </head>
      <body className="flex min-h-dvh flex-col bg-bg text-ink">
        <a
          href="#main"
          className="sr-only-focusable fixed left-4 top-4 z-[100] rounded-full bg-signal px-4 py-2 text-signal-ink"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteFooter />
        <Overlays />
      </body>
    </html>
  );
}
