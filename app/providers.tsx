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
  const language = useKundaliStore((state) => state.language);
  const chartStyle = useKundaliStore((state) => state.chartStyle);
  const viewPreferences = useKundaliStore((state) => state.viewPreferences);
  const useDevanagari = language === "hi" || language === "mr";
  const useSymbols = chartStyle === "placidus"
    || viewPreferences.usePlanetIcons
    || viewPreferences.useSignIcons
    || viewPreferences.cuspLabelSignStyle === "glyph";

  const optionalFonts = (
    <>
      {useDevanagari && <DevanagariFontStyles />}
      {useSymbols && <SymbolsFontStyles />}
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
