"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import type { CelestialLanguage, EphemerisResponse, PlanetPosition } from "@/lib/kundali-types";

const AspectsTab = dynamic(() => import("@/components/dashboard-tabs/aspects-tab"));
const StrengthAnalysisTab = dynamic(() => import("@/components/dashboard-tabs/strength-analysis-tab"));

type Subtab = "aspects" | "yogas" | "upagrahas";

export default function AspectsAndYogasTab({
  data,
  language,
  useSignIcons,
}: {
  data: (EphemerisResponse & { planets: PlanetPosition[] }) | null;
  language: CelestialLanguage;
  useSignIcons: boolean;
}) {
  const [subtab, setSubtab] = useState<Subtab>("aspects");

  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Aspects and yogas" className="flex flex-wrap gap-1 rounded-xl border border-border bg-card p-1">
        {([
          ["aspects", "Aspects (Drishti)"],
          ["yogas", "Yogas"],
          ["upagrahas", "Upagrahas"],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={subtab === id}
            onClick={() => setSubtab(id)}
            className={`rounded-lg px-3 py-2 text-xs ${subtab === id ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {subtab === "aspects" && (
        <AspectsTab data={data} language={language} useSignIcons={useSignIcons} />
      )}
      {subtab === "yogas" && (
        <StrengthAnalysisTab data={data} section="yogas" />
      )}
      {subtab === "upagrahas" && (
        <StrengthAnalysisTab data={data} section="upagrahas" />
      )}
    </div>
  );
}
