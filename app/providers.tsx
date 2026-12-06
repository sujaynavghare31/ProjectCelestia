"use client";

import dynamic from "next/dynamic";
import { ClerkProvider } from "@clerk/nextjs";
import { ThemeProvider } from "next-themes";
import { isLocalClerkFallback } from "@/lib/clerk-config";
import { useKundaliStore } from "@/lib/kundali-store";

const DevanagariFontStyles = dynamic(() => import("@/components/ui/DevanagariFontStyles"), {
  ssr: false,
});
const SymbolsFontStyles = dynamic(() => import("@/components/ui/SymbolsFontStyles"), {
  ssr: false,
});

export function Providers({ children }: Readonly<{ children: React.ReactNode }>) {
  const needsDevanagariFont = useKundaliStore((state) => state.language === "hi" || state.language === "mr");
  const needsSymbolsFont = useKundaliStore((state) => state.chartStyle === "placidus"
    || state.viewPreferences.usePlanetIcons
    || state.viewPreferences.useSignIcons
    || state.viewPreferences.cuspLabelSignStyle === "glyph");

  const optionalFonts = (
    <>
      {needsDevanagariFont && <DevanagariFontStyles />}
      {needsSymbolsFont && <SymbolsFontStyles />}
    </>
  );

  if (isLocalClerkFallback) {
    return (
      <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
        {optionalFonts}
        {children}
      </ThemeProvider>
    );
  }

  return (
    <ClerkProvider>
      <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
        {optionalFonts}
        {children}
      </ThemeProvider>
    </ClerkProvider>
  );
}
