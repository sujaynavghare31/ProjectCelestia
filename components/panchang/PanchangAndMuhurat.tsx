"use client";

import { useState } from "react";
import dynamic from "next/dynamic";

const PanchangDashboard = dynamic(() => import("@/components/panchang/PanchangDashboard"));
const MuhuratFinder = dynamic(() => import("@/components/panchang/MuhuratFinder"));

export default function PanchangAndMuhurat() {
  const [view, setView] = useState<"panchang" | "muhurat">("panchang");
  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Panchang and Muhurat" className="inline-flex rounded-xl border border-border bg-card p-1">
        {([["panchang", "Daily Panchang"], ["muhurat", "Muhurat finder"]] as const).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={view === id} onClick={() => setView(id)} className={`rounded-lg px-4 py-2 text-sm ${view === id ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}>{label}</button>
        ))}
      </div>
      {view === "panchang" ? <PanchangDashboard /> : <MuhuratFinder />}
    </div>
  );
}
