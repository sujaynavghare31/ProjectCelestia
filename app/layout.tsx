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
import "@fontsource/noto-sans-symbols-2/400.css";
import "@fontsource/noto-sans-devanagari/400.css";
import "@fontsource/noto-sans-devanagari/600.css";
import "./globals.css";
import { Providers } from "./providers";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "Project Celestia — Vedic Astrology",
  description: "A personal dashboard for Vedic astrology, charts, and numerology.",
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