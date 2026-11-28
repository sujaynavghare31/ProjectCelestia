"use client";

import { useMemo, useState } from "react";
import type { EphemerisResponse } from "@/lib/kundali-types";
import { essentialDignities, SIGN_NAMES } from "@/src/lib/strength/essentialDignities";

function dm(degree: number) {
  const total = Math.round(degree * 60);
  return `${Math.floor(total / 60)}°${String(total % 60).padStart(2, "0")}′`;
}

export default function EssentialDignitiesCard({ data }: { data: EphemerisResponse | null }) {
  const [zodiac, setZodiac] = useState<"tropical" | "chart">("tropical");
  const chartIsTropical = (data?.ayanamsa.degrees ?? 0) === 0;
  const result = useMemo(() => {
    if (!data) return null;
    const shift = zodiac === "tropical" ? data.ayanamsa.degrees : 0;
    return essentialDignities(data.planets, data.ascendant.longitude, shift);
  }, [data, zodiac]);
  if (!data || !result) return null;
  const total = result.rows.reduce((sum, row) => sum + row.score, 0);

  return (
    <section className="rounded-xl border border-border bg-card p-4 shadow-sm" aria-labelledby="essential-dignities-heading">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 id="essential-dignities-heading" className="text-sm font-semibold">Essential dignities (Western)</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Lilly scores: domicile +5 · exaltation +4 · triplicity +3 (Dorothean, {result.isDayChart ? "day" : "night"} chart) · Egyptian term +2 · Chaldean face +1 · detriment −5 · fall −4 · peregrine −5.
          </p>
        </div>
        <div role="group" aria-label="Zodiac for essential dignities" className="flex rounded-lg bg-muted p-1 text-xs">
          <button type="button" aria-pressed={zodiac === "tropical"} onClick={() => setZodiac("tropical")} className={`rounded-md px-2 py-1 ${zodiac === "tropical" ? "bg-card font-semibold shadow-sm" : "text-muted-foreground"}`}>Tropical (Western)</button>
          <button type="button" aria-pressed={zodiac === "chart"} disabled={chartIsTropical} onClick={() => setZodiac("chart")} className={`rounded-md px-2 py-1 ${zodiac === "chart" ? "bg-card font-semibold shadow-sm" : "text-muted-foreground"} disabled:opacity-50`}>Nirayana</button>
        </div>
      </div>
      <div className="mt-3 max-w-full overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-xs">
          <thead className="text-muted-foreground">
            <tr><th className="px-2 py-2">Planet</th><th>Position</th><th>Ruler</th><th>Exalt.</th><th>Triplicity (D/N/P)</th><th>Term</th><th>Face</th><th>Dignities</th><th className="pr-2 text-right">Score</th></tr>
          </thead>
          <tbody className="divide-y divide-border">
            {result.rows.map((row) => (
              <tr key={row.planet}>
                <th scope="row" className="px-2 py-2 font-semibold">{row.planet}</th>
                <td className="whitespace-nowrap">{SIGN_NAMES[row.sign]} {dm(row.degree)}</td>
                <td className={row.domicile ? "font-semibold text-emerald-700 dark:text-emerald-300" : ""}>{row.rulers.domicile}</td>
                <td className={row.exaltation ? "font-semibold text-emerald-700 dark:text-emerald-300" : ""}>{row.rulers.exaltation}</td>
                <td className={row.triplicity ? "font-semibold text-emerald-700 dark:text-emerald-300" : ""}>{row.rulers.triplicity.join(" / ")}</td>
                <td className={row.term ? "font-semibold text-emerald-700 dark:text-emerald-300" : ""}>{row.rulers.term}</td>
                <td className={row.face ? "font-semibold text-emerald-700 dark:text-emerald-300" : ""}>{row.rulers.face}</td>
                <td>
                  <span className="flex flex-wrap gap-1">
                    {row.labels.map((label) => (
                      <span key={label} className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${label.includes("−") ? "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300" : "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"}`}>{label}</span>
                    ))}
                  </span>
                </td>
                <td className={`pr-2 text-right font-semibold tabular-nums ${row.score > 0 ? "text-emerald-700 dark:text-emerald-300" : row.score < 0 ? "text-rose-700 dark:text-rose-300" : ""}`}>{row.score > 0 ? `+${row.score}` : row.score}</td>
              </tr>
            ))}
            <tr className="bg-muted/30 font-semibold"><td className="px-2 py-2" colSpan={8}>Total</td><td className="pr-2 text-right tabular-nums">{total > 0 ? `+${total}` : total}</td></tr>
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">Essential dignities are a Western technique defined in the tropical zodiac; &quot;Chart zodiac&quot; applies the same tables to your selected ayanamsa for comparison.</p>
    </section>
  );
}
