"use client";

import { useMemo, useState } from "react";
import { ELEMENTS, ELEMENT_MEANING, GLYPH, MODALITIES, MODALITY_MEANING, elementGrid } from "@/src/lib/western/elements";

const ELEMENT_COLOR = { Fire: "text-red-600 dark:text-red-400", Earth: "text-green-600 dark:text-green-400", Air: "text-orange-500 dark:text-orange-300", Water: "text-blue-600 dark:text-blue-400" } as const;

export function ElementModalityGrid({ bodies, tropicalShift, chartSidereal }: { bodies: Array<{ name: string; longitude: number }>; tropicalShift: number; chartSidereal: boolean }) {
  const [tropical, setTropical] = useState(false);
  const grid = useMemo(() => elementGrid(bodies.map((b) => ({ name: b.name, longitude: b.longitude + (tropical && chartSidereal ? tropicalShift : 0) }))), [bodies, tropical, chartSidereal, tropicalShift]);
  return (
    <section className="min-w-0 rounded-xl border border-border bg-card p-4 shadow-sm lg:col-span-2" aria-labelledby="element-grid-heading">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 id="element-grid-heading" className="text-sm font-semibold">Triplicity &amp; Quadruplicity</h3>
        {chartSidereal && <label className="flex items-center gap-1 text-xs text-muted-foreground"><input type="checkbox" checked={tropical} onChange={(e) => setTropical(e.target.checked)} /> Use tropical (Sayana) signs</label>}
      </div>
      <div className="flex flex-wrap items-start gap-6">
        <table className="border-collapse text-center text-sm" aria-label="Planets by element and modality">
          <thead><tr><th className="w-8" />{MODALITIES.map((m) => <th key={m} title={m} className="w-28 pb-1 font-semibold">{m[0]}</th>)}<th className="w-10 pb-1 text-xs text-muted-foreground">Σ</th></tr></thead>
          <tbody>
            {ELEMENTS.map((e) => (
              <tr key={e}>
                <th title={e} className="pr-2 font-semibold">{e[0]}</th>
                {MODALITIES.map((m) => (
                  <td key={m} className={`h-11 border border-amber-200 bg-amber-50/60 px-2 text-lg leading-tight dark:border-amber-900/50 dark:bg-amber-950/10 ${ELEMENT_COLOR[e]}`}>
                    {grid.cells[e][m].map((n) => <span key={n} title={n} className="mx-0.5 inline-block">{GLYPH[n] ?? n.slice(0, 2)}</span>)}
                  </td>
                ))}
                <td className="text-xs text-muted-foreground">{grid.elementCount[e]}</td>
              </tr>
            ))}
            <tr><th className="pr-2 text-xs text-muted-foreground">Σ</th>{MODALITIES.map((m) => <td key={m} className="pt-1 text-xs text-muted-foreground">{grid.modalityCount[m]}</td>)}<td /></tr>
          </tbody>
        </table>
        <div className="min-w-[220px] flex-1 space-y-1 text-xs text-muted-foreground">
          <p><strong className="text-foreground">Rows:</strong> F Fire · E Earth · A Air · W Water. <strong className="text-foreground">Columns:</strong> C Cardinal · F Fixed · M Mutable.</p>
          <p><strong className="text-foreground">Strongest element:</strong> {grid.dominantElement.join(", ")} — {grid.dominantElement.map((e) => ELEMENT_MEANING[e]).join("; ")}.</p>
          <p><strong className="text-foreground">Strongest mode:</strong> {grid.dominantModality.join(", ")} — {grid.dominantModality.map((m) => MODALITY_MEANING[m]).join("; ")}.</p>
          {grid.missingElement.length > 0 && <p><strong className="text-foreground">Missing element:</strong> {grid.missingElement.join(", ")} — {grid.missingElement.map((e) => ELEMENT_MEANING[e]).join("; ")} may need conscious effort.</p>}
        </div>
      </div>
    </section>
  );
}
