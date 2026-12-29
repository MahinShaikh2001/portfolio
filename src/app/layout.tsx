import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "./folio.css";
import { profile, SITE_URL } from "@/content/profile";
import { PREFS_SCRIPT } from "@/lib/prefs";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { Overlays } from "@/components/site/Overlays";
import { personJsonLd } from "@/lib/seo";
import { engineeringKeywords } from "@/content/showcase";

const inter = localFont({
  src: "./fonts/inter-latin.woff2",
  variable: "--font-inter",
  display: "swap",
  weight: "100 900",
});
const spaceGrotesk = localFont({ src: "./fonts/space-grotesk-latin.woff2", variable: "--font-space-grotesk", display: "swap", weight: "300 700" });
const mono = localFont({
  src: "./fonts/jetbrains-mono-latin.woff2",
  variable: "--font-jetbrains",
  display: "swap",
  weight: "400 500",
  adjustFontFallback: false,
});
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${profile.name} — AI & ML Engineer | Generative AI, Deep Learning and RAG`,
    template: `%s — ${profile.name}`,
  },
  description: profile.seoDescription,
  keywords: engineeringKeywords,
  applicationName: "Mahin — Intelligence in Motion",
  authors: [{ name: profile.name, url: SITE_URL }],
  creator: profile.name,
  alternates: { canonical: "/" },
  openGraph: {
    type: "profile",
    siteName: "Mahin — Intelligence in Motion",
    title: `${profile.name} — ${profile.title}`,
    description: profile.seoDescription,
    url: "/",
    locale: "en_US",
    firstName: "Mohamad Mahin",
    lastName: "Shaikh",
  },
  twitter: { card: "summary_large_image", title: `${profile.name} — ${profile.title}`, description: profile.seoDescription },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0c1423" },
    { media: "(prefers-color-scheme: light)", color: "#f2f4f7" },
  ],
  colorScheme: "dark light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${inter.variable} ${spaceGrotesk.variable} ${mono.variable} antialiased`}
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
