import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
// Bundled fonts: the same typefaces in Chrome, Edge, Firefox and Safari (no reliance on OS / browser defaults).
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/noto-serif/400.css";
import "@fontsource/noto-serif/600.css";
import "@fontsource/jetbrains-mono/400.css";
import "./globals.css";
import { Providers } from "./providers";
import { SITE_URL } from "@/lib/seo/routes";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Project Celestia — Free Vedic Astrology: Kundli, Panchang, KP, Jaimini & Jamakkol", template: "%s | Project Celestia" },
  description: "Free Vedic astrology portal: kundli with all vargas, dashas, KP astrology and horary, Jaimini, Jamakkol prasannam, Nadi birth-time rectification, panchang, muhurat, numerology and kundli milan.",
  applicationName: "Project Celestia",
  authors: [{ name: "Sujay Navghare" }, { name: "Ashutosh Vashishth" }],
  creator: "Project Celestia",
  openGraph: { type: "website", siteName: "Project Celestia", locale: "en_IN", url: "/" },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  // Paste the codes from Google Search Console / Bing Webmaster Tools into these environment variables.
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } : undefined,
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-w-0 overflow-x-clip font-sans antialiased">
        <Providers>
          {children}
          <Analytics />
        </Providers>
      </body>
    </html>
  );
}